# Session Cost (TypeScript)

Every Steel session can carry a small bag of string metadata, and every released session has an exact dollar cost. Put the two together and you have per-customer billing: tag each session with the customer it ran for, then ask Steel what it cost. This recipe does one job for a customer, tags it, releases it, fetches the cost, and then totals every released session that customer has ever run.

```typescript
const session = await client.sessions.create({
  metadata: { customer_id: CUSTOMER_ID },
});

await client.sessions.updateMetadata(session.id, {
  metadata: { release: RELEASE, status: "done" },
});
```

The `customer_id` goes on at creation, so the session is attributable from its first second. `updateMetadata()` then merges more keys in while the job runs. It is a merge, not a replace: keys you leave out stay put, and setting a key to `null` removes it. That means two parts of your code can tag the same session (one writes `release`, another writes `status`) without overwriting each other. If you want to wipe the bag and start over, `replaceMetadata()` is the replace-everything version.

## Cost after release

`sessions.cost()` only answers for a released session. The cost is finalized when browser time stops, so `runJob` calls `release()` in a `finally` block and only then asks for the number. Finalization is not instant. Right after release, `cost()` answers HTTP 409 with code `cost_not_finalized` and a `retry-after` of 2 seconds. The SDK retries that on its own (2 retries by default), and `fetchCost` catches any 409 that still gets through and tries again every 2 seconds, up to 5 times.

The response is precise to the micro-dollar:

```typescript
cost.totalCost;               // 0.000194
cost.usage.browser;           // { unit: "second", value: 7 }
cost.usage.captcha.solves;    // 0
cost.usage.proxy.bytes;       // 0
```

`totalCost` is not rounded to cents, so you can pass it straight to Stripe metered billing or your own ledger and the sums still match Steel's invoice. The `usage` block tells you why: browser time, captcha solves, and proxy bytes are the three things you pay for.

## Totals per customer

`customerTotal` turns metadata into a query. `sessions.list()` accepts exact-match metadata filters, and the SDK returns an async iterator that follows `nextCursor` for you:

```typescript
for await (const s of client.sessions.list({
  metadata: { customer_id: customerId },
  status: "released",
})) {
  const cost = await client.sessions.cost(s.id);
  total += cost.totalCost;
}
```

That is one `cost()` call per session, which is fine for a nightly job but slow for thousands of sessions. Add `createdAfter` and `createdBefore` to scope the list to one billing period. Values are matched as strings, so a number you stored as `3` matches a filter of `"3"`.

## Run it

```bash
cd examples/session-cost-ts
cp .env.example .env          # set STEEL_API_KEY
npm install
npm start
```

Get a key at [app.steel.dev/settings/api-keys](https://app.steel.dev/settings/api-keys). `CUSTOMER_ID` and `RELEASE` are optional.

Your output varies. Structure looks like this:

```text
Steel session cost (TypeScript)
============================================================
Session 4d12cf24-d3d0-80e0-9e2f-1471be4147c1 created for cus_demo_001
Metadata now: { status: 'done', release: '2026.12.09', customer_id: 'cus_demo_001' }
Session released
Cost: $0.000194 (browser 7 second, captcha solves 0, proxy 0 bytes)

Totalling released sessions for cus_demo_001...
cus_demo_001: 2 sessions, $0.000361
```

The session idles for about 5 seconds, so one run costs about $0.0002.

## Make it yours

- **Tag from your request context.** Pass your tenant id, user id, or job id into `create()`. Keys must start with a letter and can't start with `steel_`. You get up to 50 keys.
- **Bill a period.** Add `createdAfter: "2026-12-01T00:00:00Z"` to the `list()` call and run it on the first of the month.
- **Mark outcomes.** Write `status: "failed"` in a `catch` block, then filter on it to see what failures cost you.

## Related

[Python version](../session-cost-py) groups the bill by release instead of summing one number. [session-observability-ts](../session-observability-ts) pulls logs and recordings from the same released sessions. Method reference lives in the [steel-sdk package](https://www.npmjs.com/package/steel-sdk).
