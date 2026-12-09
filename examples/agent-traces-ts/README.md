# Agent Traces (TypeScript)

`client.sessions.agentTraces(id)` returns a timeline of what happened inside a Steel session, at the level a person would describe it: clicked the "Submit order" button, changed the "Customer name:" field, navigated to `/post`. Steel records the raw browser input, merges keystrokes into one `change` per field and pointer moves into clicks, and attaches target metadata (role, accessible name, selectors) to each one.

That makes it the record to reach for when an agent run goes wrong and you want to know what it actually did, not what it said it did.

```typescript
const page = await client.sessions.agentTraces(sessionId, {
  limit: 100,
  offset,
});
```

## What the recipe does

`main` opens a session and runs a six-command batch through `sessions.commands()`: open a tab on `httpbin.org/forms/post` (a fresh session has no tab, so `navigate` alone fails), fill the name, pick a size and a topping, submit, wait for the load. It waits 3 seconds, releases the session, then calls `fetchTrace` and prints each event on one line.

Any driver produces a trace. Playwright, Puppeteer, a Computer Use agent, or a person in the live view all work the same way, because Steel captures input in the browser rather than from the client. Commands are used here only because they keep the recipe to one dependency.

## Paging and timing

The response is `{ events, hasMore, total }`. `fetchTrace` pages with `limit` and `offset` until `hasMore` is false. A 6-command run fits in one page; a long agent session can produce hundreds of events.

The trace is built from captured input, and the browser flushes it in the background. Release the session right after the last command and the trace can come back empty for good, which is why `main` waits 3 seconds before `release()`. Reading can also lag a moment, so `main` retries up to 10 times, 3 seconds apart, while the list is empty. Sessions that predate interaction capture always return an empty list, so the retry gives up rather than looping.

## Event shape

The SDK types each event as `{ [key: string]: unknown }`, so the recipe declares the fields it reads in `TraceEvent`. Every event has `type` (`navigate`, `click`, `change`, `submit`, ...) and an ISO `timestamp`. Navigations carry `navigation.url`. Element events carry `target`, with `tagName`, `role`, `accessibleName`, `attributes`, `selector.css`, and a `boundingBox`. `describe` prints the time, the type, and either the URL or the target's role and name.

## Run it

```bash
cd examples/agent-traces-ts
cp .env.example .env          # set STEEL_API_KEY
npm install
npm start
```

Get a key at [app.steel.dev/settings/api-keys](https://app.steel.dev/settings/api-keys).

Your output varies. Structure looks like this:

```text
Steel Agent Traces (TypeScript)
============================================================
Session: https://app.steel.dev/sessions/...

Task completed: 6 commands ran
Session released

--- Agent trace: 10 events ---
08:32:34.049 navigate  about:blank
08:32:34.541 navigate  https://httpbin.org/forms/post
08:32:34.627 change    textbox "Customer name:"
08:32:34.679 change    radio "Large"
08:32:34.679 click     radio "Large"
08:32:34.708 click     checkbox "Bacon"
08:32:34.709 change    checkbox "Bacon"
08:32:34.740 click     button "Submit order"
08:32:34.740 submit    form ""
08:32:34.766 navigate  https://httpbin.org/post
```

## Make it yours

- **Filter by type.** Pass `eventTypes` (for example `["click"]`) to get only the events you care about.
- **Slice by time.** `startTime` and `endTime` take ISO timestamps, useful for looking at the 30 seconds before an agent failed.
- **Trace a session you already ran.** Delete the `commands()` block and pass the id of an earlier session to `fetchTrace`.
- **Build a replay.** Each event carries the selectors Steel saw, so you can turn a trace into a Playwright script or a regression test.

## Related

[Python version](../agent-traces-py) can trace any session id and counts events by type. [browser-commands-ts](../browser-commands-ts) covers the command API used to make the run.
