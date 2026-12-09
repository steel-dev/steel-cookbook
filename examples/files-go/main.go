// Upload a local CSV to a Steel session and wire its server-side path into a remote file input over CDP.
// https://github.com/steel-dev/steel-cookbook/tree/main/examples/files-go

package main

import (
	"bytes"
	"context"
	"fmt"
	"os"
	"time"

	"github.com/chromedp/cdproto/cdp"
	"github.com/chromedp/cdproto/dom"
	"github.com/chromedp/chromedp"
	"github.com/chromedp/chromedp/remote"
	"github.com/joho/godotenv"
	steel "github.com/steel-dev/sdk/go"
	"github.com/steel-dev/sdk/go/option"
)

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

	fmt.Println("Creating Steel session...")
	sess, err := client.Sessions.New(ctx, steel.SessionNewParams{})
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

	csvBytes, err := os.ReadFile("./assets/stock.csv")
	if err != nil {
		return fmt.Errorf("read local csv: %w", err)
	}

	fmt.Println("Uploading stock.csv to the session...")
	uploaded, err := client.Sessions.Files.Upload(ctx, sess.ID, steel.SessionFileUploadParams{
		File: steel.FileParam(bytes.NewReader(csvBytes), "stock.csv", "text/csv"),
	})
	if err != nil {
		return fmt.Errorf("upload file: %w", err)
	}
	fmt.Printf("Uploaded. Path inside the session VM: %s\n", uploaded.Path)

	cdpURL := fmt.Sprintf("%s&apiKey=%s", sess.WebsocketURL, apiKey)

	allocCtx, cancelAlloc := remote.NewAllocator(ctx, cdpURL)
	defer cancelAlloc()

	browserCtx, cancelBrowser := chromedp.NewContext(allocCtx)
	defer cancelBrowser()

	runCtx, cancelRun := context.WithTimeout(browserCtx, 60*time.Second)
	defer cancelRun()

	fmt.Println("Loading csvplot.com and feeding it the uploaded file...")
	err = chromedp.Do(runCtx,
		chromedp.Navigate("https://www.csvplot.com/"),
		chromedp.WaitReady(chromedp.CSS("#load-file")),
		setRemoteFileInput("#load-file", uploaded.Path),
		waitForChart("svg.main-svg"),
	)
	if err != nil {
		return fmt.Errorf("run tasks: %w", err)
	}
	screenshot, err := chromedp.Run(runCtx, chromedp.FullScreenshot(90))
	if err != nil {
		return fmt.Errorf("screenshot: %w", err)
	}

	const shotPath = "stock.png"
	if err := os.WriteFile(shotPath, screenshot, 0o644); err != nil {
		return fmt.Errorf("write screenshot: %w", err)
	}
	fmt.Printf("Saved chart to %s\n", shotPath)

	return nil
}

func waitForChart(selector string) chromedp.Action[chromedp.Void] {
	return chromedp.Func(func(ctx context.Context, t *chromedp.Target) error {
		expr := fmt.Sprintf(`document.querySelectorAll(%q).length > 0`, selector)
		for i := 0; i < 60; i++ {
			if ready, err := chromedp.Evaluate[bool](expr)(ctx, t); err == nil && ready {
				return nil
			}
			if _, err := chromedp.Sleep(500*time.Millisecond)(ctx, t); err != nil {
				return err
			}
		}
		return fmt.Errorf("chart %q did not render", selector)
	})
}

func setRemoteFileInput(selector, remotePath string) chromedp.Action[chromedp.Void] {
	return chromedp.Func(func(ctx context.Context, t *chromedp.Target) error {
		doc, err := cdp.Call(ctx, t, dom.GetDocument, dom.GetDocumentParams{})
		if err != nil {
			return fmt.Errorf("get document: %w", err)
		}
		found, err := cdp.Call(ctx, t, dom.QuerySelector, dom.QuerySelectorParams{NodeID: doc.Root.NodeID, Selector: selector})
		if err != nil {
			return fmt.Errorf("query %q: %w", selector, err)
		}
		_, err = cdp.Call(ctx, t, dom.SetFileInputFiles, dom.SetFileInputFilesParams{Files: []string{remotePath}, NodeID: found.NodeID})
		return err
	})
}
