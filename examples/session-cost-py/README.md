# Session Cost (Python)

If you resell browser automation, you need to know what each customer's sessions cost you, down to the fraction of a cent. Steel gives you two pieces: free-form metadata on every session, and `sessions.cost()` for the exact spend of a released one. This script tags a session with a customer and a release, then prints an invoice for that customer grouped by release.

`run_job` sets `customer_id` when it creates the session and adds the rest while it runs:

```python
session = client.sessions.create(metadata={"customer_id": CUSTOMER_ID})
merged = client.sessions.update_metadata(
    session.id,
    metadata={"release": RELEASE, "status": "done"},
)
```

`update_metadata` merges. The response holds the full metadata after the merge, so `merged.metadata` shows all three keys. To drop a key, send it as `None`. Values come back as strings even if you sent a number or a bool.

## The invoice

`invoice` lists the customer's released sessions with a metadata filter, prices each one, and sums by the `release` tag:

```python
for session in client.sessions.list(status="released", metadata={"customer_id": CUSTOMER_ID}):
    cost = client.sessions.cost(session.id)
    release = (session.metadata or {}).get("release", "unknown")
    totals[release] += Decimal(str(cost.total_cost))
```

The list call pages for you. Iterating it fetches the next page when the current one runs out.

Two choices here matter for billing. First, totals use `Decimal`. `total_cost` is a float with six decimal places (micro-dollars), and adding hundreds of floats drifts. Going through `str` keeps the digits Steel sent. Second, a session whose cost isn't ready raises `APIStatusError`, and `invoice` skips it rather than crashing. It gets picked up on the next run.

Grouping by release is the useful part. When a new version of your automation ships, you see right away whether it costs more per run than the last one.

## Cost is final only after release

`cost()` is for released sessions. That's why `run_job` releases in a `finally` block. Right after release, `cost()` answers HTTP 409 with code `cost_not_finalized` while the number is being finalized. The SDK retries that on its own (2 retries by default, honoring `retry-after`), and `wait_for_cost` catches any 409 that still gets through and tries again every 2 seconds, up to 5 times.

## Run it

```bash
cd examples/session-cost-py
cp .env.example .env          # set STEEL_API_KEY
uv run main.py
```

Grab a key at [app.steel.dev/settings/api-keys](https://app.steel.dev/settings/api-keys). Set `CUSTOMER_ID` and `RELEASE` in `.env` to try different tags. Run it twice with two `RELEASE` values to see two invoice lines.

Your output varies. Structure looks like this:

```text
Steel session cost (Python)
============================================================
Session 4d12cf1a-20b0-80c8-8a52-7851478567e3 started for cus_demo_001
Metadata: {'status': 'done', 'release': '2026.12.09', 'customer_id': 'cus_demo_001'}
Session released
This run: $0.000194 (7.0 second browser, 0 captcha solves, 0 proxy bytes)

Invoice lines for cus_demo_001, grouped by release:
  2026.12.09       $0.000555
  total            $0.000555
```

Each run keeps a session open for about 5 seconds, which costs about $0.0002.

## Make it yours

- **Swap the grouping key.** Group by `user_id`, `workflow`, or anything else you tag, not just `release`.
- **Cap the window.** Pass `created_after` and `created_before` (strings or `datetime`) to `list()` to price one billing month.
- **Push to billing.** Send each `cost.total_cost` to your metered billing provider as soon as `wait_for_cost` returns.

## Related

[TypeScript version](../session-cost-ts) does the same tagging and sums one total per customer. [session-observability-py](../session-observability-py) audits what a released session actually did.
