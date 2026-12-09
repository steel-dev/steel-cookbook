# Hermes Agent Starter (Python)

[Hermes Agent](https://github.com/NousResearch/hermes-agent) from Nous Research ships a `browser` toolset (`browser_navigate`, `browser_snapshot`, `browser_click`, `browser_type`, and more) backed by the agent-browser CLI. By default it starts a local headless Chromium. If `BROWSER_CDP_URL` is set, every browser tool attaches to that endpoint instead. This recipe sets it to a Steel session and runs one task through `AIAgent`.

```python
session = steel.sessions.create()
os.environ["BROWSER_CDP_URL"] = f"{session.websocket_url}&apiKey={STEEL_API_KEY}"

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

Hermes reads `BROWSER_CDP_URL` each time a browser tool runs, so setting it after import is fine. `enabled_toolsets=["browser"]` keeps the agent from reaching for terminal or file tools on a task that only needs the web.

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

A run takes ~6-12 tool calls and under a minute. Your output varies. Structure looks like this:

```text
Session: https://app.steel.dev/sessions/ab12cd34…
1. owner/repo (1,204 stars today): …
2. …
3. …
Session released. Replay: https://app.steel.dev/sessions/ab12cd34…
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
