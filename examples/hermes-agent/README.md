# Hermes Agent Starter (Python)

[Hermes Agent](https://github.com/NousResearch/hermes-agent) from Nous Research ships a `browser` toolset (`browser_navigate`, `browser_snapshot`, `browser_click`, `browser_type`, and more) backed by the agent-browser CLI. By default it starts a local headless Chromium. If `BROWSER_CDP_URL` is set, every browser tool attaches to that endpoint instead. This recipe sets it to a Steel session and runs one task through `AIAgent`.

```python
session = steel.sessions.create()
os.environ["BROWSER_CDP_URL"] = (
    f"wss://connect.steel.dev/?apiKey={STEEL_API_KEY}&sessionId={session.id}"
)

agent = AIAgent(
    provider="anthropic",
    api_key=ANTHROPIC_API_KEY,
    model="claude-sonnet-5-5",
    enabled_toolsets=["browser"],
    max_iterations=20,
    quiet_mode=True,
)
print(agent.chat(TASK))
```

Note the `/` before `?`. agent-browser rejects `session.websocket_url` as-is (`wss://connect.steel.dev?sessionId=...`) with `CDP WebSocket connect failed: HTTP error: 400 Bad Request`, so the recipe builds the URL with an explicit path. Hermes reads `BROWSER_CDP_URL` each time a browser tool runs, so setting it after import is fine. `enabled_toolsets=["browser"]` keeps the agent from reaching for terminal or file tools on a task that only needs the web.

## Run it

Hermes shells out to agent-browser, so Node must be on your `PATH`. Hermes falls back to `npx agent-browser` if the CLI isn't installed globally; installing it once avoids the download on every run:

```bash
npm install -g agent-browser
```

Then:

```bash
cd examples/hermes-agent
cp .env.example .env          # set STEEL_API_KEY and ANTHROPIC_API_KEY
uv run main.py
```

Keys from [app.steel.dev](https://app.steel.dev/settings/api-keys) and [console.anthropic.com](https://console.anthropic.com/). Skip `agent-browser install`; there is no local Chromium to download.

A run takes about a minute. Your output varies. Structure looks like this:

```text
Session: https://app.steel.dev/sessions/4d12cfd3-1698-80de-b750-e6acfd913e48
Top 3 repositories on GitHub Trending (today), in the order the page lists them:

1. **ChromeDevTools/chrome-devtools-mcp** has 62,468 stars (398 today). It is "Chrome DevTools for coding agents."
2. **helm/helm** has 30,801 stars (23 today). It is "The Kubernetes Package Manager."
3. **RinDig/icm-architect** has 10,291 stars (1,709 today). ...
Session released. Replay: https://app.steel.dev/sessions/4d12cfd3-1698-80de-b750-e6acfd913e48
```

## Using the Hermes CLI instead

The same wiring works for the interactive `hermes` CLI. Create a Steel session, then either export `BROWSER_CDP_URL` before launching `hermes`, or run `/browser connect <url>` inside a chat. Release the session from the Steel dashboard or API when you're done, since the CLI won't do it for you.

## Make it yours

- **Change the task.** Set `TASK` in `.env`.
- **Add tools.** Append toolsets such as `"web"` to `enabled_toolsets` when the agent should search before browsing.
- **Pick another model.** `claude-opus-5-5` for long multi-page flows, `claude-haiku-5-5` for quick lookups.
- **Harden the session.** Pass `use_proxy=True` or `solve_captcha=True` to `sessions.create()`.

## Related

[Hermes Agent docs](https://hermes-agent.nousresearch.com/docs) · [agent-browser](../agent-browser) · [Browser Use](../browser-use)
