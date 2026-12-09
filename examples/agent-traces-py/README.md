# Agent Traces (Python)

Every Steel session keeps a semantic log of the interactions inside it. `client.sessions.agent_traces(session_id)` returns that log as a list of events (clicks, field changes, form submits, navigations), each tagged with what was hit: the element's role, accessible name, and selectors. Low-level input is merged first, so ten keystrokes in one field show up as one `change` event.

The recipe is a small trace reader. Point it at a session and it prints a count per event type and then the timeline.

```python
def read_trace(session_id: str) -> list[dict]:
    events: list[dict] = []
    offset = 0
    while True:
        page = client.sessions.agent_traces(session_id, limit=100, offset=offset)
        events.extend(page.events)
        if not page.has_more or not page.events:
            return events
        offset += len(page.events)
```

## Bring your own session

Set `SESSION_ID` in `.env` to read the trace of a session you already ran: a Browser Use agent, a Playwright script, a person in the live view. The trace does not depend on how the browser was driven.

Leave it empty and `make_some_history` creates a throwaway session and gives it something to record: open a tab on `httpbin.org/forms/post` (a fresh session has no tab, so `navigate` alone fails), fill the phone number, pick a size and two toppings, and submit. It uses `sessions.commands()` so the recipe needs nothing beyond `steel-sdk`. It waits 3 seconds and then releases the session before reading.

## Things to know

- **Events are plain dicts.** The SDK types them as `Dict[str, object]` because the fields vary by event type. Every event has `type` and `timestamp`. Navigations add `navigation.url`; element events add `target` with `role`, `accessibleName`, `tagName`, `selector`, and `boundingBox`. The recipe groups on `type` and prints the URL or the target's role and name.
- **Don't release too fast.** The browser flushes the trace in the background. Release right after the last command and the trace can stay empty for good, hence the 3-second pause in `make_some_history`.
- **The trace can lag.** Right after a session ends the list may still be empty. `main` checks up to 5 times, 2 seconds apart.
- **Old sessions return nothing.** Sessions from before interaction capture existed always come back empty, not as an error.

## Run it

```bash
cd examples/agent-traces-py
cp .env.example .env          # set STEEL_API_KEY, optionally SESSION_ID
uv run main.py
```

Grab a key at [app.steel.dev/settings/api-keys](https://app.steel.dev/settings/api-keys).

Your output varies, and so do the event fields. Structure looks like this:

```text
Steel Agent Traces (Python)
============================================================
Session: https://app.steel.dev/sessions/...
Ran 7 commands, state completed

12 events for 4d12cf2a-0b30-80dc-bc7c-a2149c78a829
  change         4
  click          4
  navigate       3
  submit         1

--- Timeline ---
08:32:27.873 navigate  about:blank
08:32:28.406 navigate  https://httpbin.org/forms/post
08:32:28.513 change    textbox "Telephone:"
08:32:28.552 click     radio "Small"
08:32:28.553 change    radio "Small"
...
08:32:28.669 click     button "Submit order"
08:32:28.671 submit    form ""
08:32:28.706 navigate  https://httpbin.org/post
```

Reading a trace costs no browser time. Only `make_some_history` runs a session, for a few seconds.

## Make it yours

- **Only some events.** `event_types=["click", "navigate"]` filters on the server.
- **A time window.** `start_time` and `end_time` accept a `datetime` or an ISO string.
- **Audit an agent.** Run your agent, then compare its own step log against this trace to see where it claimed one click and made another.
- **Save it.** Dump `events` to a JSONL file per session to keep a record you can diff between runs.

## Related

[TypeScript version](../agent-traces-ts) traces a form submission it runs itself. [browser-commands-py](../browser-commands-py) explains the command API behind `make_some_history`.
