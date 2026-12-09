# Skyvern Starter (Python)

[Skyvern](https://github.com/Skyvern-AI/skyvern) runs browser tasks with an LLM that reads screenshots and the DOM, then plans and executes actions until a goal is met. `Skyvern.local()` runs the whole engine in your process (in-memory SQLite, no server), and `run_task(browser_address=...)` hands it a browser you already have. Here that browser is a Steel session.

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
run = await skyvern.run_task(
    prompt=TASK,
    browser_address=f"{session.websocket_url}&apiKey={STEEL_API_KEY}",
    data_extraction_schema=SCHEMA,
    max_steps=10,
    wait_for_completion=True,
)
```

The embedded engine connects to `browser_address` over CDP (its log shows `Connecting browser CDP connection remote_browser_url=wss://connect.steel.dev...`), so the agent loop drives the Steel browser, not a local Chromium.

`run_task` gets no `url`. Skyvern then runs a task-generation prompt that reads the URL, the navigation goal, and the extraction goal out of `TASK`. That extraction goal is what fills `run.output`. If you pass `url=` (or use `page.agent.run_task()`, which always passes the current page URL), the v1 engine navigates but skips extraction, and `run.output` comes back `null`.

## Run it

```bash
cd examples/skyvern
cp .env.example .env          # set STEEL_API_KEY and ANTHROPIC_API_KEY
uv run main.py
```

Keys from [app.steel.dev](https://app.steel.dev/settings/api-keys) and [console.anthropic.com](https://console.anthropic.com/). The first `uv run` installs `skyvern[local]`, which is large (the embedded server, LiteLLM, cloud SDKs), so expect a minute or two. You don't need `playwright install`; Steel supplies the browser.

`wait_for_completion=True` blocks until the task finishes. The default task (open Hacker News, click `past`, extract 3 stories) took ~2 minutes and 6 LLM calls in testing. Your output varies. Structure looks like this:

```text
Session: https://app.steel.dev/sessions/4d12cf22-9c28-80db-8324-3bad405bb3c1

Status: completed
{
  "stories": [
    {
      "title": "Tell HN: Ten years ago I asked HN for help",
      "points": 1473,
      "url": "item?id=50805617"
    },
    {
      "title": "Nano Banana 3",
      "points": 1032,
      "url": "https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/"
    },
    ...
  ]
}
Session released. Replay: https://app.steel.dev/sessions/4d12cf22-9c28-80db-8324-3bad405bb3c1
```

Skyvern logs each step as structured log lines while it works. The session replay URL shows every click it made.

## Make it yours

- **Change the task.** Set `TASK` in `.env` (include the start URL in it), and edit `SCHEMA` so `run.output` comes back in the shape you want.
- **Switch models.** `model_name` is a LiteLLM id. `anthropic/claude-opus-5-5` is slower and better on long forms; `anthropic/claude-haiku-5-5` is cheaper for simple pages. Update `required_env_vars` if you change provider.
- **Raise the step cap.** `max_steps=10` stops runaway loops. Multi-page flows need more.
- **Log in first.** Pair with [credentials](../credentials-py) so the session starts signed in.

## Related

[Skyvern docs](https://www.skyvern.com/docs) · [Browser Use](../browser-use) · [Playwright (Python)](../playwright-py)
