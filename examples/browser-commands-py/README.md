# Browser Commands (Python)

Steel sessions accept browser commands over the REST API. `client.sessions.commands(session_id, commands=[...])` takes a list of dicts, each with a `"command"` key, runs them in order in the session's Chrome, and returns a result per command. You never open a CDP connection, and the only dependency is `steel-sdk`.

The recipe does what an agent does on an unfamiliar page: look, pick something, act, check where it landed.

```python
response = run(session.id, {"command": "find", "target": {"role": "link"}})
ref = response.results[0].matches[0].ref

response = run(
    session.id,
    {"command": "click", "target": ref},
    {"command": "wait", "load": "load"},
    {"command": "get", "what": "title"},
    {"command": "get", "what": "url"},
)
```

## Opening a tab

A fresh session has no open tab, so a bare `navigate` fails with `tab_not_found`. The first batch starts with `{"command": "tab", "action": "new", "url": TARGET_URL}`, which opens the tab and loads the page in one step. After that, `navigate` works on the open tab.

## Refs

A ref (like `e7`) is a short handle Steel gives every element you can act on. You get refs two ways. `snapshot` returns the page's accessibility tree as text with a ref on each actionable line, which is the format to paste into an LLM prompt. `find` takes a locator such as `{"role": "link"}` and returns structured `matches`, each with `ref`, `role`, and `name`. The recipe prints the snapshot so you can see it, then uses `find` to pick a link, so it never parses the snapshot text itself.

Refs belong to the page they came from. Once a click navigates away, an old ref fails with a `stale_ref` error code. Take a new `snapshot` or run `find` again after any navigation.

## The `run` helper

`commands()` stops at the first failure but does not raise: the call succeeds and the failed command shows up in `response.results` with `ok=False` and an `error`. `run` turns that into an exception so `main` reads top to bottom. Drop it if you want to recover from a failed command yourself, for example by retrying with a fresh snapshot.

Results come back in the order you sent the commands, so `response.results[-2].value` is the title and `response.results[-1].value` is the URL.

## Run it

```bash
cd examples/browser-commands-py
cp .env.example .env          # set STEEL_API_KEY
uv run main.py
```

Grab a key at [app.steel.dev/settings/api-keys](https://app.steel.dev/settings/api-keys). Set `TARGET_URL` to try another page; the default is `https://example.com`.

Your output varies. Structure looks like this:

```text
Steel Browser Commands (Python)
============================================================
Session: https://app.steel.dev/sessions/...

--- Snapshot ---
- link "Learn more" [ref=e1]

Found 1 links. First: 'Learn more' (e1)
Landed on: Example Domains
URL: https://www.iana.org/help/example-domains
Effect: applied

Session released
```

`effect` is `applied` when the page changed, `none` when nothing happened, and `unknown` when Steel could not tell. A whole run is three HTTP calls and a few seconds of session time.

## Make it yours

- **Filter the snapshot.** `{"command": "snapshot", "compact": True, "depth": 6}` keeps the text short enough for small context windows.
- **Fill forms.** `{"command": "fill", "target": {"label": "Email"}, "value": "..."}` and `{"command": "press", "key": "Enter"}` cover most logins and searches.
- **Capture the page.** `screenshot`, `pdf`, and `get` with `"what": "markdown"` all run as commands in the same batch.
- **Observe after acting.** Pass `observe={"mode": "snapshot"}` to get a fresh snapshot in `response.observe.snapshot` without a separate command.

## Related

[TypeScript version](../browser-commands-ts) fills a form with locator targets. [agent-traces-py](../agent-traces-py) shows the trace a run like this leaves behind. For a full browser library on the same session, see [playwright-py](../playwright-py).
