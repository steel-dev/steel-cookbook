# Agent Traces (Python)

Every Steel session keeps a semantic log of the interactions inside it. `client.sessions.agent_traces(session_id)` returns that log as a list of events (clicks, typing, scrolls, drags, navigations), each tagged with what was hit: the element's role, accessible name, and selectors. Low-level input is merged first, so ten keystrokes in one field show up as one typing event.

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

Leave it empty and `make_some_history` creates a throwaway session and gives it something to record: open `example.com`, click its link, wait, go back, scroll 400 pixels. It uses `sessions.commands()` so the recipe needs nothing beyond `steel-sdk`, then releases the session before reading.

## Things to know

- **Events are plain dicts.** The SDK types them as `Dict[str, object]` because the fields vary by event type. The recipe groups on `type`, falling back to `eventType`, and prints each event as JSON so you can see the real keys before you rely on any.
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
Ran 5 commands, state completed

7 events for 3f2a...
  navigation     3
  click          1
  scroll         1
  ...

--- Timeline ---
{"type": "navigation", "url": "https://example.com/", ...}
{"type": "click", "target": {"role": "link", "name": "Learn more", ...}, ...}
...
```

Reading a trace costs no browser time. Only `make_some_history` runs a session, for a few seconds.

## Make it yours

- **Only some events.** `event_types=["click", "navigation"]` filters on the server.
- **A time window.** `start_time` and `end_time` accept a `datetime` or an ISO string.
- **Audit an agent.** Run your agent, then compare its own step log against this trace to see where it claimed one click and made another.
- **Save it.** Dump `events` to a JSONL file per session to keep a record you can diff between runs.

## Related

[TypeScript version](../agent-traces-ts) traces a form submission it runs itself. [browser-commands-py](../browser-commands-py) explains the command API behind `make_some_history`.
