# Claude Computer Use (Go)

Two typed unions meet in this recipe. Claude's Messages API returns computer toolset calls (`left_click` at `[640, 412]`, `type "claude opus"`, `scroll down 3`); Steel's Sessions Computer endpoint accepts a discriminated union of actions (`click_mouse`, `type_text`, `scroll`) and returns a screenshot. `main.go` is the agent loop that translates one into the other and feeds the screenshot back, using the official `anthropic-sdk-go` and `github.com/steel-dev/sdk/go` SDKs end to end with no hand-rolled HTTP.

A Steel session is a headful Chromium in a VM. The Computer endpoint (`client.Sessions.Computer`) runs a mouse or keyboard action server-side and, when you pass `Screenshot: true`, returns a base64 PNG in the same call. So one round-trip both acts and observes.

## Constructing a Steel action

Steel models its action request as a tagged union. In Go that is `SessionComputerParams`, whose `Body` field takes exactly one of the `SessionComputerParamsBody*` variant structs. Each variant carries its own `Action` constant, which the SDK sends as the tag, so you build the struct and hand it over:

```go
req := steel.SessionComputerParamsBodyClickMouse{
    Action:      steel.F(steel.SessionComputerParamsBodyClickMouseActionClickMouse),
    Button:      steel.F(button),
    Coordinates: steel.F(coords),
    Screenshot:  steel.F(true),
}
resp, err := a.steelClient.Sessions.Computer(ctx, a.session.ID, steel.SessionComputerParams{Body: req})
img := resp.Base64Image // string, base64 PNG
```

`executeComputerAction` is one big `switch` over Claude's action names that builds the right variant for each: `left_click` and friends become a `SessionComputerParamsBodyClickMouse` (with `NumClicks` 2 or 3 for double and triple), `type` becomes `SessionComputerParamsBodyTypeText`, `scroll` becomes a `SessionComputerParamsBodyScroll` with pixel deltas. Two translation details carry over from the Python and TypeScript versions: `scroll_amount` is multiplied by 100 pixels per step, and key names like `CTRL+A` run through `normalizeKey` (`CTRL` to `Control`, `ESC` to `Escape`, `UP` to `ArrowUp`) before they reach `press_key`.

Every field on these structs is a `param.Field`, so each value goes in through `steel.F`, and a field you never set, such as `HoldKeys` when Claude sends no modifier, stays out of the request.

## Reading Claude's turn

The response side is the other union. `Message.Content` is a slice of `ContentBlockUnion`; `block.AsAny()` returns the concrete variant for a type switch:

```go
for _, block := range msg.Content {
    switch v := block.AsAny().(type) {
    case anthropic.TextBlock:
        // narration; print it
    case anthropic.ToolUseBlock:
        // v.Name is the action, v.Input its arguments
    }
}
```

With the computer toolset, each call is its own `ToolUseBlock` whose `Name` is the action (`left_click`, `type`, `key`) and whose `ToolsetName` is `"computer"`. `Input` arrives as `any`; `processResponse` marshals it to JSON and unmarshals into a small `computerAction` struct to read `coordinate`, `text`, `start_coordinate`, and the rest. The assistant turn is echoed with `msg.ToParam()`, so thinking blocks and the `toolset_name` tags go back unchanged.

Screenshots return to Claude as a `tool_result` whose content is a base64 image, built in `screenshotResult`. The `anthropic-sdk-go` ships `NewToolResultBlock` for text results, but an image result needs the explicit struct: a `ToolResultBlockParam` whose `Content` holds an `ImageBlockParam` with a `Base64ImageSourceParam`. The `ToolUseID` ties the screenshot back to the call that produced it, and `ToolsetName: anthropic.String("computer")` is required on every toolset result.

## The loop

`executeTask` seeds the history with the system prompt and the task, then on each turn calls the Messages API and processes the response:

```go
resp, err := a.anthropicClient.Messages.New(ctx, anthropic.MessageNewParams{
    Model:     anthropic.ModelClaudeOpus5_5,
    MaxTokens: 16000,
    Messages:  a.messages,
    Tools:     a.tools,
})
```

The tool is declared once in `NewAgent` as a `ToolUnionParam` holding a `ComputerToolset20260801Param` with `zoom` disabled. The toolset takes no display size: Claude clicks in the pixel space of the screenshots, so the 1280x768 Steel `Dimensions` are the coordinate system. Three conditions end the loop: Claude returns only text (task done), the last assistant messages overlap more than 80% by word content (`wordOverlap`, a cheap stall detector), or the iteration count hits `maxIterations` (50).

## Run it

```bash
cd examples/claude-computer-use-go
cp .env.example .env          # set STEEL_API_KEY and ANTHROPIC_API_KEY
go run .
```

Get keys from [app.steel.dev](https://app.steel.dev/settings/api-keys) and [console.anthropic.com](https://console.anthropic.com/). The default task lives in `.env` as `TASK`; override it per run:

```bash
TASK="Find the current weather in New York City" go run .
```

Your output varies. Structure looks like this:

```text
Steel Session created successfully!
View live session at: https://app.steel.dev/sessions/ab12cd34...

Executing task: Go to Steel.dev and find the latest news
============================================================
I'll navigate to Steel.dev and look for the latest news.
key({"text":"ctrl+l"})
type({"text":"https://steel.dev"})
key({"text":"Return"})
screenshot({})
...
Task complete - no further actions requested

============================================================
TASK EXECUTION COMPLETED
Duration: 78.4 seconds
Releasing Steel session...
```

Expect roughly 60 to 180 seconds and 10 to 40 loop iterations for a simple browsing task. A run costs a few cents of browser time plus the Anthropic tokens for each screenshot. Steel bills per session-minute, so the `defer agent.cleanup(ctx)` in `main` that releases the session is not optional: skip it and the browser runs until the 900000 ms timeout set in `initialize`.

## Make it yours

- **Change the task.** Edit `TASK` in `.env` or pass it inline.
- **Tune the viewport.** `viewportWidth` and `viewportHeight` set the Steel `Dimensions`, which are also Claude's coordinate space. Stay at or below 1920x1080; the API rejects oversized screenshots.
- **Rework the system prompt.** `browserSystemPrompt` is where the browsing conventions live: date injection, the screenshot-after-submit rule, black-screen recovery.
- **Raise the ceiling.** `maxIterations` is the safety net for long tasks.
- **Hand off auth.** Pass `SessionContext` to `Sessions.New` to start authenticated. See [credentials](../credentials-ts) and [auth-context](../auth-context-ts).

## Related

[Python version](../claude-computer-use-py) · [TypeScript version](../claude-computer-use-ts) · [OpenAI computer use in Go](../openai-computer-use-go) · [Anthropic computer use docs](https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool)
