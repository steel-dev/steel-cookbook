// Store a credential in Steel's vault and let a session auto-fill the login form, no auth code in the automation.
// https://github.com/steel-dev/steel-cookbook/tree/main/examples/credentials-go

package main

import (
	"context"
	"fmt"
	"os"
	"time"

	"github.com/chromedp/cdproto/cdp"
	"github.com/chromedp/cdproto/security"
	"github.com/chromedp/chromedp"
	"github.com/chromedp/chromedp/remote"
	"github.com/joho/godotenv"
	steel "github.com/steel-dev/sdk/go"
	"github.com/steel-dev/sdk/go/option"
)

const origin = "https://demo.testfire.net"

func main() {
	_ = godotenv.Load()

	apiKey := os.Getenv("STEEL_API_KEY")
	if apiKey == "" {
		fmt.Println("Set STEEL_API_KEY in your environment or .env file.")
		fmt.Println("Get a key at https://app.steel.dev/settings/api-keys")
		os.Exit(1)
	}

	if err := run(apiKey); err != nil {
		fmt.Println("Error:", err)
		os.Exit(1)
	}
}

// evalString runs a JS expression with a short timeout so a navigation that
// destroys the execution context mid-eval bounces back instead of blocking.
func evalString(ctx context.Context, t *chromedp.Target, expr string) string {
	ictx, cancel := context.WithTimeout(ctx, 2*time.Second)
	defer cancel()
	out, _ := chromedp.Evaluate[string](expr)(ictx, t)
	return out
}

// waitForAutofill polls the login form until Steel injects the vaulted username,
// before the credential's auto-submit navigates away.
func waitForAutofill(selector string) chromedp.Action[string] {
	expr := fmt.Sprintf(`(document.querySelector(%q) ? document.querySelector(%q).value : "").trim()`, selector, selector)
	return func(ctx context.Context, t *chromedp.Target) (string, error) {
		for i := 0; i < 100; i++ {
			if v := evalString(ctx, t, expr); v != "" {
				return v, nil
			}
			if _, err := chromedp.Sleep(200*time.Millisecond)(ctx, t); err != nil {
				return "", err
			}
		}
		return "", nil
	}
}

func run(apiKey string) error {
	ctx := context.Background()
	client := steel.NewClient(option.WithSteelAPIKey(apiKey))

	fmt.Println("Storing credential...")
	existing, err := client.Credentials.List(ctx, steel.CredentialListParams{
		Origin: steel.F(origin),
	})
	if err != nil {
		return fmt.Errorf("list credentials: %w", err)
	}
	if len(existing.Credentials) > 0 {
		fmt.Println("Credential already exists, moving on.")
	} else {
		if _, err := client.Credentials.New(ctx, steel.CredentialNewParams{
			Origin: steel.F(origin),
			Value:  steel.F(map[string]string{"username": "admin", "password": "admin"}),
		}); err != nil {
			return fmt.Errorf("create credential: %w", err)
		}
		fmt.Println("Credential stored.")
	}

	fmt.Println("Creating Steel session with credentials enabled...")
	sess, err := client.Sessions.New(ctx, steel.SessionNewParams{
		Credentials: steel.F(steel.SessionNewParamsCredentials{}),
	})
	if err != nil {
		return fmt.Errorf("create session: %w", err)
	}
	fmt.Printf("Session created. Watch it live at %s\n", sess.SessionViewerURL)

	defer func() {
		fmt.Println("Releasing session...")
		if _, err := client.Sessions.Release(ctx, sess.ID); err != nil {
			fmt.Println("Release failed:", err)
		}
	}()

	cdpURL := fmt.Sprintf("%s&apiKey=%s", sess.WebsocketURL, apiKey)

	allocCtx, cancelAlloc := remote.NewAllocator(ctx, cdpURL)
	defer cancelAlloc()

	browserCtx, cancelBrowser := chromedp.NewContext(allocCtx)
	defer cancelBrowser()

	runCtx, cancelRun := context.WithTimeout(browserCtx, 60*time.Second)
	defer cancelRun()

	fmt.Println("Opening the login page; Steel auto-fills it from the vault...")
	err = chromedp.Do(runCtx,
		chromedp.Func(func(ctx context.Context, t *chromedp.Target) error {
			if _, err := cdp.Call(ctx, t, security.Enable, cdp.Empty{}); err != nil {
				return err
			}
			_, err := cdp.Call(ctx, t, security.SetIgnoreCertificateErrors, security.SetIgnoreCertificateErrorsParams{Ignore: true})
			return err
		}),
		chromedp.Navigate(origin+"/login.jsp"),
	)
	if err != nil {
		return fmt.Errorf("run tasks: %w", err)
	}
	filledUser, err := chromedp.Run(runCtx, waitForAutofill("#uid"))
	if err != nil {
		return fmt.Errorf("run tasks: %w", err)
	}

	if filledUser != "" {
		fmt.Printf("Success: Steel auto-filled the login form with %q from the vault, no credentials in this code.\n", filledUser)
	} else {
		fmt.Println("Uh oh, the login form was not auto-filled.")
	}

	return nil
}
