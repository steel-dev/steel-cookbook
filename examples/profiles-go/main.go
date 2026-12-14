// Persist a browser identity across two Steel sessions with chromedp, proving a cart survives via a profile.
// https://github.com/steel-dev/steel-cookbook/tree/main/examples/profiles-go

package main

import (
	"context"
	"fmt"
	"os"
	"time"

	"github.com/chromedp/chromedp"
	"github.com/chromedp/chromedp/remote"
	"github.com/joho/godotenv"
	steel "github.com/steel-dev/sdk/go"
	"github.com/steel-dev/sdk/go/option"
)

const (
	booksURL = "https://demowebshop.tricentis.com/books"
	cartURL  = "https://demowebshop.tricentis.com/cart"
)

const clickAddToCart = `
(() => {
  const btn = document.querySelector(".product-box-add-to-cart-button")
    || document.querySelector("input[value='Add to cart']");
  if (!btn) return false;
  btn.click();
  return true;
})()
`

const cartQty = `
(() => {
  const el = document.querySelector(".cart-qty");
  return el ? el.textContent.trim() : "";
})()
`

const countCartRows = `document.querySelectorAll(".cart tbody tr").length`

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

func run(apiKey string) error {
	ctx := context.Background()
	client := steel.NewClient(option.WithSteelAPIKey(apiKey))

	fmt.Println("Steel Profiles Demo")
	fmt.Println("============================================================")

	profileID, viewer1, err := seedCart(ctx, client, apiKey)
	if err != nil {
		return err
	}

	fmt.Println("\nWaiting for the profile snapshot to settle...")
	time.Sleep(3 * time.Second)

	rows, viewer2, err := verifyCart(ctx, client, apiKey, profileID)
	if err != nil {
		return err
	}

	fmt.Println("\n------------------------------------------------------------")
	fmt.Printf("Profile ID: %s\n", profileID)
	fmt.Printf("Session #1 viewer: %s\n", viewer1)
	fmt.Printf("Session #2 viewer: %s\n", viewer2)

	if rows > 0 {
		fmt.Printf("Found %d item(s) in the cart. Profile persistence works.\n", rows)
	} else {
		fmt.Println("Cart was empty. Profile persistence did not carry the state forward.")
	}

	return nil
}

func seedCart(ctx context.Context, client *steel.Client, apiKey string) (string, string, error) {
	sess, err := client.Sessions.New(ctx, steel.SessionNewParams{
		PersistProfile: steel.F(true),
	})
	if err != nil {
		return "", "", fmt.Errorf("create session #1: %w", err)
	}
	defer release(ctx, client, sess.ID, "#1")

	profileID := sess.ProfileID
	fmt.Printf("\nSession #1 created with a fresh profile.\n")
	fmt.Printf("View live at %s\n", sess.SessionViewerURL)
	fmt.Printf("Profile ID: %s\n", profileID)

	browserCtx, cancel := connect(ctx, sess.WebsocketURL, apiKey)
	defer cancel()

	runCtx, cancelRun := context.WithTimeout(browserCtx, 60*time.Second)
	defer cancelRun()

	fmt.Println("Adding the first book to the cart...")
	err = chromedp.Do(runCtx,
		chromedp.Navigate(booksURL),
		chromedp.WaitVisible(chromedp.CSS(".product-grid, .item-box")),
	)
	if err != nil {
		return "", "", fmt.Errorf("seed cart: %w", err)
	}
	clicked, err := chromedp.Run(runCtx, chromedp.Evaluate[bool](clickAddToCart))
	if err != nil {
		return "", "", fmt.Errorf("seed cart: %w", err)
	}
	if err := chromedp.Do(runCtx, chromedp.Sleep(2*time.Second)); err != nil {
		return "", "", fmt.Errorf("seed cart: %w", err)
	}
	qty, err := chromedp.Run(runCtx, chromedp.Evaluate[string](cartQty))
	if err != nil {
		return "", "", fmt.Errorf("seed cart: %w", err)
	}
	if !clicked {
		return "", "", fmt.Errorf("no add-to-cart button found on %s", booksURL)
	}
	fmt.Printf("Added item. Header cart count now reads %q.\n", qty)

	return profileID, sess.SessionViewerURL, nil
}

func verifyCart(ctx context.Context, client *steel.Client, apiKey, profileID string) (int, string, error) {
	sess, err := client.Sessions.New(ctx, steel.SessionNewParams{
		PersistProfile: steel.F(true),
		ProfileID:      steel.F(profileID),
	})
	if err != nil {
		return 0, "", fmt.Errorf("create session #2: %w", err)
	}
	defer release(ctx, client, sess.ID, "#2")

	fmt.Printf("\nSession #2 created from profile %s.\n", profileID)
	fmt.Printf("View live at %s\n", sess.SessionViewerURL)

	browserCtx, cancel := connect(ctx, sess.WebsocketURL, apiKey)
	defer cancel()

	runCtx, cancelRun := context.WithTimeout(browserCtx, 60*time.Second)
	defer cancelRun()

	fmt.Println("Opening the cart in the new browser...")
	err = chromedp.Do(runCtx,
		chromedp.Navigate(cartURL),
		chromedp.WaitVisible(chromedp.CSS(".page-title")),
	)
	if err != nil {
		return 0, "", fmt.Errorf("verify cart: %w", err)
	}
	rows, err := chromedp.Run(runCtx, chromedp.Evaluate[int](countCartRows))
	if err != nil {
		return 0, "", fmt.Errorf("verify cart: %w", err)
	}

	return rows, sess.SessionViewerURL, nil
}

func connect(ctx context.Context, websocketURL, apiKey string) (context.Context, context.CancelFunc) {
	cdpURL := fmt.Sprintf("%s&apiKey=%s", websocketURL, apiKey)
	allocCtx, cancelAlloc := remote.NewAllocator(ctx, cdpURL)
	browserCtx, cancelBrowser := chromedp.NewContext(allocCtx)
	return browserCtx, func() {
		cancelBrowser()
		cancelAlloc()
	}
}

func release(ctx context.Context, client *steel.Client, id, label string) {
	fmt.Printf("Releasing session %s...\n", label)
	if _, err := client.Sessions.Release(ctx, id); err != nil {
		fmt.Printf("Release of %s failed: %v\n", label, err)
	}
}
