# Notte Starter (Python)

Notte turns a live page into a structured action space (labeled interactive elements, form fields, section headings) and lets a model pick one action from it. Since 1.10, the open-source package drops the autonomous `notte.Agent` loop. You drive the browser yourself, one natural-language step at a time, with `notte.Session`.

This recipe points that session at a Steel cloud browser instead of a locally-launched one.

```python
with notte.Session(cdp_url=cdp_url, headless=True) as page:
    page.execute(type="goto", url=START_URL)
    for step in STEPS:
        result = page.act(step)
    top = page.scrape(instructions=EXTRACT, response_format=TopStories, only_main_content=True)
```

`notte.Session(cdp_url=...)` is the integration surface. Notte connects over CDP to the Steel session and never launches Chromium locally. `headless=True` is required with `cdp_url`; Notte refuses headed mode for a browser it didn't launch.

The three calls do different jobs:

- `execute(type="goto", ...)` runs a typed action with no model involved.
- `act("...")` observes the page, asks a decider for one operation (click, type, select, scroll) and one element, then runs it. It returns an `ActResult` with `status` (`executed`, `done`, `blocked`, ...), the chosen `operation` and a `confidence`.
- `scrape(instructions=..., response_format=TopStories)` turns the page into markdown and has the model fill the Pydantic `TopStories` model. `only_main_content=True` trims navigation and footers before the model sees the page.

## Pointing Notte at Claude

`act` and `scrape` need a model. Notte's LLM backend talks to any OpenAI-compatible endpoint, configured through environment variables. `main.py` sets defaults before importing `notte` so they use Claude through Anthropic's OpenAI-compatible API:

```python
os.environ.setdefault("NOTTE_ACT_DECIDER", "llm")
os.environ.setdefault("NOTTE_LLM_BASE_URL", "https://api.anthropic.com/v1")
os.environ.setdefault("NOTTE_LLM_API_KEY", ANTHROPIC_API_KEY)
os.environ.setdefault("NOTTE_LLM_MODEL", MODEL)
```

`NOTTE_ACT_DECIDER=llm` forces the LLM decider. Without it, Notte prefers TypeSafe's Jev classifier when `TYPESAFE_API_KEY` or `OPENROUTER_API_KEY` is set. The default model is `claude-haiku-4-5`; set `NOTTE_LLM_MODEL` in `.env` to override it.

Two limits of this endpoint shape what the recipe can do:

- Notte sends `temperature=0.0` on every decision. The 5.5 Claude models reject `temperature` (`temperature is deprecated for this model`), so stay on a 4.x model such as `claude-haiku-4-5` or `claude-sonnet-4-6`.
- Notte's field writer (the model call that produces the text for a `type ...` step) asks for `response_format: {"type": "json_object"}`, which Anthropic's compatibility API rejects. Click, select, and scroll steps work; typing steps fail. Use an OpenAI or OpenRouter endpoint in the `NOTTE_LLM_*` variables if your steps need to type.

## Run it

```bash
cd examples/notte
cp .env.example .env          # set STEEL_API_KEY and ANTHROPIC_API_KEY
uv run main.py
```

Get keys from [app.steel.dev](https://app.steel.dev/settings/api-keys) and [console.anthropic.com](https://console.anthropic.com/). The session viewer URL prints as the script starts. The default steps open Hacker News, click `past`, and scrape the top 3 titles in ~35 seconds.

Your output varies. Structure looks like this:

```text
Steel + Notte Assistant
============================================================

Starting Steel browser session...
Steel Session created!
View session at https://app.steel.dev/sessions/4d12cf61-7320-80cc-ac09-f5eff5d6c675

Opened https://news.ycombinator.com
[executed] click the "past" link in the top bar -> Clicked on element

============================================================
TASK EXECUTION COMPLETED
============================================================
Duration: 34.6 seconds
1. Tell HN: Ten years ago I asked HN for help
2. Nano Banana 3
3. Security Update Regarding HashiCorp CI Systems
============================================================
Releasing Steel session...
Session completed. View replay at https://app.steel.dev/sessions/4d12cf61-7320-80cc-ac09-f5eff5d6c675
Done!
```

The `finally` block calls `client.sessions.release(session.id)` so the Steel session stops billing even when a step fails.

## Make it yours

- **Change the steps.** Edit `STEPS` in `main.py`. Each entry is one action, so split "log in" into "type the email", "type the password", "click sign in". `act` only sees elements in the viewport; a link further down the page can produce a scroll instead of a click.
- **Pass secrets as variables.** `page.act('type {{email}} in the email field', variables={"email": ...})` substitutes the value after the model call, so it never reaches the model.
- **Change the start page.** Set `START_URL` in `.env`.
- **Swap the model.** Set `NOTTE_LLM_MODEL=claude-sonnet-4-6` for harder pages.
- **Turn on stealth.** Add `use_proxy=True`, `solve_captcha=True`, or `session_timeout=1800000` to `client.sessions.create()` for sites with anti-bot.

## Related

[Notte docs](https://docs.notte.cc) · [Notte on GitHub](https://github.com/nottelabs/notte)
