# Session Observability (Python)

When an automation misbehaves in production, the browser is already gone. Steel keeps two records of it you can pull after release: the browser event log from `sessions.logs()`, and the rrweb DOM recording from `sessions.events()`. This script runs a one-click job on example.com in a `headless=True` session, then audits it. Headless matters: headful sessions are recorded as video, and `events()` returns an empty list for them. It counts every log entry by type and saves the recording to `recording.json`.

## Reading all the logs

`logs()` pages with `limit` and `offset`. `all_logs` is a generator that walks every page until `has_more` is false:

```python
def all_logs(session_id):
    offset = 0
    while True:
        page = client.sessions.logs(session_id, limit=100, offset=offset)
        yield from page.events
        if not page.has_more:
            return
        offset += len(page.events)
```

Because it's a generator, `main` feeds it straight into a `Counter` and never holds more than one page in memory. Each event has `id`, `timestamp`, `type`, and `log`. The type counts are a quick health check: a run with a pile of error-type entries, or none of the navigation entries you expect, tells you where to look before you open a replay.

To narrow it down, pass `event_types=[...]`, or `start_time` and `end_time`. Both accept a `datetime` or an ISO string.

## Saving the recording

`events()` returns a list of rrweb events. Steel builds the recording after release, so `fetch_recording` tries every 3 seconds, up to 10 times. If it's still empty, the script tells you to try again later rather than writing an empty file.

The JSON plays back in [rrweb-player](https://github.com/rrweb-io/rrweb/tree/master/packages/rrweb-player) or any rrweb-compatible viewer. You can also pass `compressed=True` to `events()` if you're storing many recordings.

`sessions.hls()` is left out on purpose. It returns a video playlist, but it needs app auth or an RTC token, and a plain API key isn't enough.

## Run it

```bash
cd examples/session-observability-py
cp .env.example .env          # set STEEL_API_KEY
uv run main.py
```

Grab a key at [app.steel.dev/settings/api-keys](https://app.steel.dev/settings/api-keys). Playwright connects to Steel's remote browser, so you don't need `playwright install`.

Your output varies. Structure looks like this:

```text
Steel session observability (Python)
============================================================
Session 4d12cf6e-9270-80d4-9faf-6806b104724f (watch live: https://app.steel.dev/sessions/4d12cf6e-9270-80d4-9faf-6806b104724f)
Landed on https://www.iana.org/help/example-domains
Released

Log events by type:
      3  Navigation

Wrote 2 rrweb events to recording.json
```

The whole thing takes 15 to 30 seconds and costs a fraction of a cent.

## Make it yours

- **Run it as a post-mortem.** Drop `run_job` and pass in the id of a session that failed earlier.
- **Alert on counts.** Fail a CI job when the error-type count crosses a threshold.
- **Archive.** Write `recording.json` to object storage named by session id.

## Related

[TypeScript version](../session-observability-ts) prints the first page of logs line by line. [session-cost-py](../session-cost-py) prices released sessions with metadata. [playwright-py](../playwright-py) covers the CDP connection.
