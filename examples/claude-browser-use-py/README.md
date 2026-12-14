# Claude Browser Use (Python)

`main.py` is about 380 lines, and most of it is one class. `SteelBrowser` subclasses `anthropic.tools.browser.BetaAbstractBrowserToolset20260801` and gives Claude's browser use tool (`browser_toolset_20260801`) a real Chromium to act on: a Steel cloud session that Playwright's sync API attaches to with `connect_over_cdp`. Each member tool Claude can call is a plain method with the same name: `navigate`, `read_page`, `left_click`, `type`, `screenshot`, `switch_tab`, and the rest.

```python
class SteelBrowser(BetaAbstractBrowserToolset20260801):
    def navigate(self, context, input) -> BetaBrowserNavigateResult:
        page = self._page(input.tab_id)
        ...
        response = page.goto(url, wait_until="domcontentloaded")
        return BetaBrowserNavigateResult(
            url=page.url, title=page.title(), status=response.status if response else None
        )

    def type(self, context, input):
        self._page(input.tab_id).keyboard.type(input.text)
```

`input` arrives as a parsed pydantic model, so `input.target.ref` and `input.from_.x` work directly. Return nothing from an action member and the SDK tells Claude `Clicked.` or a similar acknowledgment. Return a string from `read_page`, `find`, or `get_page_text` and Claude reads that string. The base class builds each `tool_result`, adds `"toolset_name": "browser"`, and appends a `browser_state` block from `_browser_state`. When one call in a batch fails, it answers the remaining calls with `is_error` and `Not executed: an earlier action in this turn failed.` You never write that bookkeeping yourself.

The toolset instance goes into `tools` as is, and `client.beta.messages.tool_runner` runs the agent loop:

```python
with SteelBrowser(context) as tools:
    runner = client.beta.messages.tool_runner(
        model="claude-opus-5-5",
        max_tokens=16000,
        max_iterations=MAX_STEPS,
        tools=[tools],
        messages=[{"role": "user", "content": TASK}],
    )
    for message in runner:
        ...
        if message.stop_reason == "refusal":
            break
```

The request has no `temperature` and no `tool_choice`. Thinking is adaptive by default on Opus 5.5.

## What the driver decides

The SDK fixes the protocol. These choices are yours, and this recipe makes them as follows:

- **Refs.** `SNAPSHOT_JS` runs in the page, stamps a `data-claude-ref="ref_N"` attribute on each visible element worth naming, and prints one `role "name" [ref_N]` line per element, indented by nesting. The attribute stays on the node, so a ref is valid until the node goes away. `_locate` raises `ToolError` telling Claude to re-read the page when a ref is gone. `find` ranks lines of the same snapshot by keyword overlap.
- **Tabs.** Every Playwright `Page` gets an id (`tab-1`, `tab-2`, ...) in `_track`. A `context.on("page")` listener records popups so `_browser_state` can report them as `tab_opened`.
- **Keys.** Claude writes chords like `ctrl+a` or `Return`. `playwright_keys` maps them to Playwright names (`Control+a`, `Enter`).
- **Viewport.** The session and every page are 1280x800. Screenshots come back already within the image limits, so coordinates need no scaling.
- **Off by default.** `javascript_exec`, `file_upload`, `read_console`, and `read_network` aren't implemented. The SDK marks unimplemented members as disabled, so Claude never sees them.

One gotcha: `_browser_state` must return `state_changes` as a list. Return `[]` when nothing changed, not `None`. A `None` fails pydantic validation, and the SDK stops the whole run with `ToolsetUsageError`.

## Run it

```bash
cd examples/claude-browser-use-py
cp .env.example .env          # set STEEL_API_KEY and ANTHROPIC_API_KEY
uv run main.py
```

Keys come from [app.steel.dev](https://app.steel.dev/settings/api-keys) and [platform.claude.com](https://platform.claude.com/). Set `TASK` in `.env` to change the job. Steel prints a session URL first, and you can open it to watch the browser.

Your output varies. Structure looks like this:

```text
Steel session: https://app.steel.dev/sessions/4d12d4f0-...
Task: Open https://en.wikipedia.org, type 'Bessemer process' into the search box, open the article, and quote its first sentence.

  navigate {"url": "https://en.wikipedia.org"}
  find {"query": "search input box"}
  left_click {"target": {"type": "ref", "ref": "ref_9"}}
  type {"text": "Bessemer process"}
  key {"text": "Return"}
  wait {"duration": 2}
  get_page_text {}
Claude: I searched for "Bessemer process" on Wikipedia, and the search went straight to the article (https://en.wikipedia.org/wiki/Bessemer_process). Its first sentence is:

> "The Bessemer process was the first inexpensive industrial process for the mass production of steel from molten pig iron before the development of the open hearth furnace."

Session released.
```

That is seven member calls across a few model turns, finishing in well under a minute. `MAX_STEPS = 15` bounds the runner. The outer `try`/`finally` calls `steel.sessions.release()` even when the run raises, so you don't keep paying for an idle browser.

## Make it yours

- **Restrict hosts.** Pass `url_policy=` to `super().__init__()` and raise `ToolError` for anything off your allowlist. The driver itself only refuses non-http(s) schemes.
- **Human in the loop.** The `confirm=` option runs before each call. Use it to pause before anything that submits, buys, or sends.
- **Go async.** `BetaAsyncAbstractBrowserToolset20260801` takes `async def` members, which pairs with `playwright.async_api` if the agent lives inside an asyncio app.
- **Start authenticated.** Attach saved state when you create the session, as in [credentials-py](../credentials-py) or [profiles-py](../profiles-py).

## Related

[TypeScript version](../claude-browser-use-ts) · [Claude Computer Use](../claude-computer-use-py) · [Browser use tool docs](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool) · [SDK toolset guide](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-sdk)
