"""
Tag Steel sessions with a customer id and roll up exact session cost per customer.
https://github.com/steel-dev/steel-cookbook/tree/main/examples/session-cost-py
"""

import os
import sys
import time
from collections import defaultdict
from decimal import Decimal

from dotenv import load_dotenv
from steel import Steel, APIStatusError

load_dotenv()

STEEL_API_KEY = os.getenv("STEEL_API_KEY") or "your-steel-api-key-here"
CUSTOMER_ID = os.getenv("CUSTOMER_ID") or "cus_demo_001"
RELEASE = os.getenv("RELEASE") or "2026.12.09"

client = Steel(steel_api_key=STEEL_API_KEY)


def wait_for_cost(session_id: str, attempts: int = 10):
    for attempt in range(1, attempts + 1):
        try:
            cost = client.sessions.cost(session_id)
            if cost.usage.browser.value > 0 or attempt == attempts:
                return cost
        except APIStatusError:
            if attempt == attempts:
                raise
        time.sleep(2)


def run_job() -> str:
    session = client.sessions.create(metadata={"customer_id": CUSTOMER_ID})
    print(f"Session {session.id} started for {CUSTOMER_ID}")
    try:
        time.sleep(5)
        merged = client.sessions.update_metadata(
            session.id,
            metadata={"release": RELEASE, "status": "done"},
        )
        print(f"Metadata: {merged.metadata}")
    finally:
        client.sessions.release(session.id)
        print("Session released")
    return session.id


def invoice() -> dict[str, Decimal]:
    totals: dict[str, Decimal] = defaultdict(Decimal)
    for session in client.sessions.list(status="released", metadata={"customer_id": CUSTOMER_ID}):
        try:
            cost = client.sessions.cost(session.id)
        except APIStatusError:
            continue
        release = (session.metadata or {}).get("release", "unknown")
        totals[release] += Decimal(str(cost.total_cost))
    return totals


def main():
    print("Steel session cost (Python)")
    print("=" * 60)

    if STEEL_API_KEY == "your-steel-api-key-here":
        print("WARNING: Set STEEL_API_KEY in .env before running.")
        print("   Get your API key at: https://app.steel.dev/settings/api-keys")
        sys.exit(1)

    session_id = run_job()
    cost = wait_for_cost(session_id)
    usage = cost.usage
    print(
        f"This run: ${cost.total_cost:.6f} "
        f"({usage.browser.value} {usage.browser.unit} browser, "
        f"{usage.captcha.solves} captcha solves, {usage.proxy.bytes} proxy bytes)"
    )

    print(f"\nInvoice lines for {CUSTOMER_ID}, grouped by release:")
    totals = invoice()
    for release, amount in sorted(totals.items()):
        print(f"  {release:<16} ${amount:.6f}")
    print(f"  {'total':<16} ${sum(totals.values(), Decimal(0)):.6f}")


if __name__ == "__main__":
    main()
