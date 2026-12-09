# Skyvern Starter (Python)

[Skyvern](https://github.com/Skyvern-AI/skyvern) runs browser tasks with an LLM that reads screenshots and the DOM, then plans and executes actions until a goal is met. `Skyvern.local()` runs the whole engine in your process (in-memory SQLite, no server), and `connect_to_browser_over_cdp()` hands it a browser you already have. Here that browser is a Steel session.

```python
skyvern = Skyvern.local(
    llm_config=LLMConfig(
        model_name="anthropic/claude-sonnet-5-5",
        required_env_vars=["ANTHROPIC_API_KEY"],
        supports_vision=True,
        add_assistant_prefix=False,
    ),
    use_in_memory_db=True,
)

session = steel.sessions.create()
browser = await skyvern.connect_to_browser_over_cdp(
    f"{session.websocket_url}&apiKey={STEEL_API_KEY}"
)
page = await browser.get_working_page()
```

Skyvern attaches with Playwright's `connect_over_cdp` and reuses the session's first context. When `page.agent.run_task()` starts a task, it passes the same CDP URL to the embedded engine as `browser_address`, so the agent loop drives the Steel browser, not a local Chromium.

## Run it

```bash
cd examples/skyvern
cp .env.example .env          # set STEEL_API_KEY and ANTHROPIC_API_KEY
uv run main.py
```

Keys from [app.steel.dev](https://app.steel.dev/settings/api-keys) and [console.anthropic.com](https://console.anthropic.com/). The first `uv run` installs `skyvern[local]`, which is large (the embedded server, LiteLLM, cloud SDKs), so expect a minute or two. You don't need `playwright install`; Steel supplies the browser.

`run_task` blocks until the task finishes. A 3-story extraction usually takes 5-8 agent steps and ~1-2 minutes. Your output varies. Structure looks like this:

```text
Session: https://app.steel.dev/sessions/ab12cd34…

Status: completed
{
  "stories": [
    { "title": "…", "points": 412, "url": "https://…" },
    …
  ]
}
Session released. Replay: https://app.steel.dev/sessions/ab12cd34…
```

Skyvern logs each step as structured JSON while it works. The session replay URL shows every click it made.

## Make it yours

- **Change the task.** Set `TASK` and `START_URL` in `.env`, and edit `SCHEMA` so `run.output` comes back in the shape you want.
- **Switch models.** `model_name` is a LiteLLM id. `anthropic/claude-opus-5-5` is slower and better on long forms; `anthropic/claude-haiku-5-5` is cheaper for simple pages. Update `required_env_vars` if you change provider.
- **Raise the step cap.** `max_steps=10` stops runaway loops. Multi-page flows need more.
- **Log in first.** Pair with [credentials](../credentials-py) so the session starts signed in.

## Related

[Skyvern docs](https://www.skyvern.com/docs) · [Browser Use](../browser-use) · [Playwright (Python)](../playwright-py)
