# Notte Starter (Python)

Notte turns a live page into a structured action space (labeled interactive elements, form fields, section headings) and lets a model pick one action from it. Since 1.10, the open-source package drops the autonomous `notte.Agent` loop. You drive the browser yourself, one natural-language step at a time, with `notte.Session`.

This recipe points that session at a Steel cloud browser instead of a locally-launched one.

```python
with notte.Session(cdp_url=cdp_url) as page:
    page.execute(type="goto", url=START_URL)
    for step in STEPS:
        result = page.act(step)
    article = page.scrape(instructions=EXTRACT, response_format=Article)
```

`notte.Session(cdp_url=...)` is the integration surface. Notte connects over CDP to the Steel session and never launches Chromium locally.

The three calls do different jobs:

- `execute(type="goto", ...)` runs a typed action with no model involved.
- `act("...")` observes the page, asks a decider for one operation (click, type, select, scroll) and one element, then runs it. It returns an `ActResult` with `status` (`executed`, `done`, `blocked`, ...), the chosen `operation` and a `confidence`.
- `scrape(instructions=..., response_format=Article)` turns the page into markdown and has the model fill the Pydantic `Article` model.

## Pointing Notte at Claude

`act` and `scrape` need a model. Notte's LLM backend talks to any OpenAI-compatible endpoint, configured through environment variables. `main.py` sets defaults before importing `notte` so they use Claude through Anthropic's OpenAI-compatible API:

```python
os.environ.setdefault("NOTTE_ACT_DECIDER", "llm")
os.environ.setdefault("NOTTE_LLM_BASE_URL", "https://api.anthropic.com/v1")
os.environ.setdefault("NOTTE_LLM_API_KEY", ANTHROPIC_API_KEY)
os.environ.setdefault("NOTTE_LLM_MODEL", MODEL)
```

`NOTTE_ACT_DECIDER=llm` forces the LLM decider. Without it, Notte prefers TypeSafe's Jev classifier when `TYPESAFE_API_KEY` or `OPENROUTER_API_KEY` is set. The default model is `claude-haiku-5-5`; set `NOTTE_LLM_MODEL` in `.env` to override it.

## Run it

```bash
cd examples/notte
cp .env.example .env          # set STEEL_API_KEY and ANTHROPIC_API_KEY
uv run main.py
```

Get keys from [app.steel.dev](https://app.steel.dev/settings/api-keys) and [console.anthropic.com](https://console.anthropic.com/). The session viewer URL prints as the script starts.

Your output varies. Structure looks like this:

```text
Steel + Notte Assistant
============================================================

Starting Steel browser session...
Steel Session created!
View session at https://app.steel.dev/sessions/ab12cd34...

Opened https://en.wikipedia.org
[executed] type "machine learning" in the search box -> fill
[executed] submit the search -> press_key

============================================================
TASK EXECUTION COMPLETED
============================================================
Duration: 18.4 seconds
Title: Machine learning
Summary:
Machine learning is a field of study in artificial intelligence...
============================================================
Releasing Steel session...
Session completed. View replay at https://app.steel.dev/sessions/ab12cd34...
Done!
```

The `finally` block calls `client.sessions.release(session.id)` so the Steel session stops billing even when a step fails.

## Make it yours

- **Change the steps.** Edit `STEPS` in `main.py`. Each entry is one action, so split "log in" into "type the email", "type the password", "click sign in".
- **Pass secrets as variables.** `page.act('type {{email}} in the email field', variables={"email": ...})` substitutes the value after the model call, so it never reaches the model.
- **Change the start page.** Set `START_URL` in `.env`.
- **Swap the model.** Set `NOTTE_LLM_MODEL=claude-sonnet-5-5` for harder pages.
- **Turn on stealth.** Add `use_proxy=True`, `solve_captcha=True`, or `session_timeout=1800000` to `client.sessions.create()` for sites with anti-bot.

## Related

[Notte docs](https://docs.notte.cc) · [Notte on GitHub](https://github.com/nottelabs/notte)
