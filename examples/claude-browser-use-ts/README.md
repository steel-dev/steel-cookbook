# Claude Browser Use (TypeScript)

Claude's browser use tool is a single entry in `tools`: `{"type": "browser_toolset_20260801"}`. It has no name and needs no beta header. Claude answers with `tool_use` blocks named after member tools (`navigate`, `read_page`, `left_click`, `type`, `screenshot`, and about 25 more), each tagged `"toolset_name": "browser"`. Your code runs them against a real browser. In this recipe that browser is a Steel cloud session, driven by Playwright over CDP.

The Anthropic SDK takes care of the protocol. `BetaAbstractBrowserToolset20260801` from `@anthropic-ai/sdk/helpers/beta/toolsets` does the bookkeeping: it builds every `tool_result`, attaches the `browser_state` block, echoes `toolset_name`, and handles the batch rule (after a failed call, it answers the rest of the turn with `Not executed: an earlier action in this turn failed.`). The SDK doesn't ship a Playwright driver, so `SteelBrowser` in `index.ts` is one. It subclasses the toolset and overrides one `protected` method per member:

```typescript
class SteelBrowser extends BetaAbstractBrowserToolset20260801 {
  constructor(private context: BrowserContext) {
    super({ browserState: () => this.snapshotState() });
    // ...
  }

  protected override async navigate(_: Ctx, input: { url: string; tab_id?: string | null }) {
    // ...
    response = await page.goto(url, { waitUntil: "domcontentloaded" });
    return { url: page.url(), title: await page.title(), status: response?.status() };
  }
}
```

The SDK finds members on the prototype. Write them as methods, not arrow-function fields, and spell the typing member `type_` because `type` already holds the toolset type string. If you don't override a member, the SDK sends it to the API as disabled. `javascript_exec`, `file_upload`, `read_console`, and `read_network` are off by default, and this driver leaves them off.

The instance goes straight into `toolRunner`, which runs the loop:

```typescript
const runner = client.beta.messages.toolRunner({
  model: "claude-opus-5-5",
  max_tokens: 16000,
  max_iterations: MAX_STEPS,
  tools: [tools],
  messages: [{ role: "user", content: TASK }],
});

for await (const message of runner) { /* print text and tool calls */ }
```

The request sends no `temperature` and no `tool_choice`. Opus 5.5 uses adaptive thinking by default. Each yielded message is checked for `stop_reason === "refusal"`, and the loop stops if Claude declines.

## Element references

`read_page` and `find` must return lines tagged `[ref_N]`, and Claude passes those refs back to `left_click`, `form_input`, and `scroll_to`. `SNAPSHOT_JS` walks the rendered DOM and stamps each visible interactive or content element with a `data-claude-ref` attribute, then prints `role "name" [ref_N]`. Since the ref lives on the node, it stays valid until the page navigates or the node is removed. `locate()` throws a `ToolError` that tells Claude to re-read the page when a ref is gone. `find` is a keyword match over that same snapshot rather than a semantic search. It works well enough for "search input box" and similar queries.

`browserState` lists every Playwright page as a tab (`tab-1`, `tab-2`, ...) and reports popups as `tab_opened`. Steel's browser is sized to 1280x800 and each page is pinned to the same viewport, so screenshots fit the image limits without scaling and Claude's coordinates map 1:1 onto `page.mouse`.

## Run it

```bash
cd examples/claude-browser-use-ts
cp .env.example .env          # set STEEL_API_KEY and ANTHROPIC_API_KEY
npm install
npm start
```

Get keys at [app.steel.dev](https://app.steel.dev/settings/api-keys) and [platform.claude.com](https://platform.claude.com/). Open the session URL the script prints to watch the run live. Set `TASK` in `.env` to give it a different job.

Your output varies. Structure looks like this:

```text
Steel session: https://app.steel.dev/sessions/4d12d423-...
Task: Go to https://news.ycombinator.com and tell me the titles of the top 3 stories.

  navigate {"url":"https://news.ycombinator.com"}
  get_page_text {}
Claude: Here are the top 3 stories on Hacker News right now:

1. **Anneal – Formal verification for Rust programs in Lean 4** (github.com/google). 392 points, 119 comments.
2. **Kodak Revives Microfilm for Long-Term Records Preservation** (kodak.com). 165 points, 76 comments.
3. **Nano Banana 3** (blog.google). 1,106 points, 515 comments.

Session released.
```

On a read-only page Claude often goes straight to `get_page_text`. Interactive tasks use refs. One Wikipedia search run went `find` -> `left_click {"target":{"type":"ref","ref":"ref_9"}}` -> `type` -> `left_click` on the search button, then read the article. That run took about 11 tool calls and under a minute.

`MAX_STEPS` caps the runner at 15 model turns. The `finally` block closes the toolset and calls `steel.sessions.release()`. If you skip the release, the session keeps billing until it times out.

## Make it yours

- **Lock down navigation.** Pass `urlPolicy` to `super()` and throw `ToolError` for hosts the task doesn't need. Right now `navigate` only refuses non-http(s) schemes.
- **Gate risky actions.** The toolset options take a `confirm` callback that runs before each call. Use it to ask a human before form submissions or purchases.
- **Stay logged in.** Create the session with a saved profile or credentials ([credentials-ts](../credentials-ts), [profiles-ts](../profiles-ts)) so Claude starts on an authenticated page.
- **Better refs.** Swap `SNAPSHOT_JS` for a CDP `Accessibility.getFullAXTree` walk if you need full ARIA roles and names.

## Related

[Python version](../claude-browser-use-py) · [Claude Computer Use](../claude-computer-use-ts) · [Browser use tool docs](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool) · [SDK toolset guide](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-sdk)
