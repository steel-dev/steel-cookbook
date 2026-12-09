# Session Observability (TypeScript)

A Steel session keeps a record of itself after you release it. `sessions.logs()` returns the browser's event log (navigations, requests, console output, and so on) and `sessions.events()` returns the rrweb recording, the DOM snapshots and mutations that replay the page as it looked. This recipe runs a two-step Playwright job on Hacker News, releases the session, then prints the first 20 log lines and writes the recording to `events.json`.

The job itself is plain Playwright over CDP. The session is created with `headless: true`. Headful sessions are recorded as video instead, and `events()` comes back empty for them. `runJob` uses the context's existing page (or opens one if there is none), opens the front page, clicks "new", and releases in a `finally` block. Everything interesting happens after release, when the browser is gone and only the record remains.

## Logs

```typescript
const logs = await client.sessions.logs(sessionId, { limit: 20 });
for (const event of logs.events) {
  console.log(event.timestamp, event.type, event.log);
}
```

Each entry has an `id`, a `timestamp`, a `type`, and a `log` string. `total` tells you how many there are, and `hasMore` tells you whether to page with `offset`. To narrow the list, pass `eventTypes` (an array of type names), or `startTime` and `endTime` as ISO timestamps. A good habit: print the distinct `type` values from one run first, then filter on the ones you care about.

## The recording

`events()` returns an array of rrweb events, typed as `unknown[]` because the shape is rrweb's, not Steel's. The recording is processed after release, so the first call can come back empty. `saveEvents` polls every 3 seconds, up to 10 times, and writes the file once events show up.

To watch it, load `events.json` into [rrweb-player](https://github.com/rrweb-io/rrweb/tree/master/packages/rrweb-player):

```typescript
import rrwebPlayer from "rrweb-player";
new rrwebPlayer({ target: document.body, props: { events } });
```

For long sessions, pass `{ limit }` to `events()` to page through the recording. The next-page token comes back in a `Next-Cursor` header, which you pass back as `pointer`.

## What about hls()?

The SDK also exposes `sessions.hls()`, which returns an HLS video playlist for the recording. It is documented as needing app auth or an RTC token, not a plain API key, so this recipe leaves it out. rrweb events are the API-key path to a replay.

## Run it

```bash
cd examples/session-observability-ts
cp .env.example .env          # set STEEL_API_KEY
npm install
npm start
```

Get a key at [app.steel.dev/settings/api-keys](https://app.steel.dev/settings/api-keys).

Your output varies. Structure looks like this:

```text
Steel session observability (TypeScript)
============================================================
Session 4d12cf4a-bc48-80ee-9bed-d51be9234dc7
Live view: https://app.steel.dev/sessions/4d12cf4a-bc48-80ee-9bed-d51be9234dc7
Visited: Hacker News
Session released

Browser logs: 4 total, showing 4
  2026-12-09T08:31:41.656Z  Navigation         {"pageId":"FAE3C96EB2A194547A7895FEF32523AE","navigation":{"url":"about:blank"},
  2026-12-09T08:31:43.840Z  Navigation         {"pageId":"13E515708B2D8261E4C076CB2DD4BFCF","navigation":{"url":"https://news.y
  ...

Saved 2 rrweb events to events.json
```

The log holds navigations, not every request, so a short job yields only a handful of entries. The 2 rrweb events are a meta event and a full DOM snapshot. A run takes about 20 seconds, and costs a fraction of a cent of browser time.

## Make it yours

- **Attach logs to failures.** Call `printLogs` from your job's `catch` block so every failed run ships with its own trail.
- **Store recordings.** Upload `events.json` to S3 keyed by session id, and link to it from your error tracker.
- **Filter.** Pass `eventTypes` to `logs()` once you know which types matter.

## Related

[Python version](../session-observability-py) pages through every log entry and counts them by type. [session-cost-ts](../session-cost-ts) prices the same released sessions. [playwright-ts](../playwright-ts) covers the connection basics.
