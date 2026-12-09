# Browser Commands (TypeScript)

`client.sessions.commands()` drives a Steel session over plain HTTP. You send a list of commands (`tab`, `snapshot`, `fill`, `click`, `get`, and about 25 others), Steel runs them in order inside the session's browser, and you get one result per command back. There is no Playwright install, no CDP socket, and no browser library in your `package.json`: just `steel-sdk`.

```typescript
const submitted = await client.sessions.commands(session.id, {
  commands: [
    { command: "fill", target: { label: "Customer name" }, value: "Ada Lovelace" },
    { command: "click", target: { role: "button", name: "Submit order" } },
    { command: "wait", load: "load" },
    { command: "get", what: "text", target: "body" },
  ],
});
```

This recipe fills the pizza order form at `httpbin.org/forms/post`, submits it, and prints the form fields httpbin echoes back.

## Targets

Every command that acts on an element takes a `target`, and the type allows three shapes:

- **A ref** like `"e12"`, taken from an earlier `snapshot`. Refs are what an LLM picks when you hand it the snapshot text.
- **A CSS selector** as a plain string, like `"body"` in the `get` call above.
- **A locator object** with fields like `role`, `name`, `label`, `text`, `placeholder`, or `testid`. The recipe uses `{ label: "Customer name" }` and `{ role: "button", name: "Submit order" }`, which match how a person would describe the element and survive class-name churn.

A fresh session has no open tab, so `navigate` would fail with `tab_not_found`. The first call in `main` runs `{ command: "tab", action: "new", url }` and then `snapshot` with `interactive: true`, which returns the accessibility tree trimmed to lines that carry refs. That printout is the view a model would get if you wired this into an agent loop.

## Reading results

`commands()` stops at the first failing command, and commands that already ran are not undone. So the response tells you two things: `state` (`completed`, `failed`, `timeout`, ...) for the batch, and `results`, one entry per command that started. Each result has `ok`, and on failure an `error` with a `code` such as `stale_ref` or `not_actionable`.

`results` is a discriminated union on `command`, so checking `r.command === "get"` narrows the type and gives you `value` without a cast. The recipe uses that to pull the snapshot string and the echoed body out of the array. httpbin returns JSON, so the recipe parses it and prints the `form` field.

## Run it

```bash
cd examples/browser-commands-ts
cp .env.example .env          # set STEEL_API_KEY
npm install
npm start
```

Get a key at [app.steel.dev/settings/api-keys](https://app.steel.dev/settings/api-keys). Open the printed session URL to watch the form get filled live.

Your output varies. Structure looks like this:

```text
Steel Browser Commands (TypeScript)
============================================================
Session: https://app.steel.dev/sessions/...

--- Interactive snapshot ---
- textbox "Customer name:" [ref=e2]
- textbox "Telephone:" [ref=e3]
- textbox "E-mail address:" [ref=e4]
- radio "Small" [checked=false, ref=e5]
- radio "Medium" [checked=false, ref=e6]
- radio "Large" [checked=false, ref=e7]
- checkbox "Bacon" [checked=false, ref=e8]
...
- textbox "Delivery instructions:" [ref=e13]
- button "Submit order" [ref=e1]

State: completed, ran 6 commands
  fill     ok
  fill     ok
  click    ok
  click    ok
  wait     ok
  get      ok

--- httpbin echoed back ---
{
  comments: '',
  custemail: '',
  custname: 'Ada Lovelace',
  custtel: '555-0100',
  delivery: '',
  size: 'medium'
}

Session released
```

A run takes ~10 seconds of session time. The `finally` block calls `sessions.release()` so the browser stops billing even when a command throws.

## Make it yours

- **Put a model in the loop.** Send the snapshot text to an LLM, ask it for the next command as JSON, and pass that straight to `commands()`. The command shapes are small enough to describe in a system prompt.
- **Get a diff instead of a full snapshot.** Pass `observe: { mode: "diff" }` and the response's `observe.diff` shows only what changed on the page since the last snapshot.
- **Make retries safe.** Send `"idempotency-key"` with a random value, or chain calls with `after: previous.next`. A retried request returns the stored result instead of clicking twice.
- **Handle long batches.** If `state` comes back `running`, poll `client.sessions.commandExecutions.retrieve(session.id, run.id)`.

## Related

[Python version](../browser-commands-py) walks a page through `find` refs instead of locators. [agent-traces-ts](../agent-traces-ts) reads back what a run like this one did. For full Playwright control over the same session, see [playwright-ts](../playwright-ts).
