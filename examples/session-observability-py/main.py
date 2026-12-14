"""
Audit a finished Steel session: count browser log types and save the rrweb recording.
https://github.com/steel-dev/steel-cookbook/tree/main/examples/session-observability-py
"""

import json
import os
import sys
import time
from collections import Counter
from pathlib import Path

from dotenv import load_dotenv
from playwright.sync_api import sync_playwright
from steel import Steel

load_dotenv()

STEEL_API_KEY = os.getenv("STEEL_API_KEY") or "your-steel-api-key-here"
RECORDING_PATH = Path(__file__).parent / "recording.json"

client = Steel(steel_api_key=STEEL_API_KEY)


def run_job() -> str:
    session = client.sessions.create(headless=True)
    print(f"Session {session.id} (watch live: {session.session_viewer_url})")
    try:
        with sync_playwright() as p:
            browser = p.chromium.connect_over_cdp(
                f"{session.websocket_url}&apiKey={STEEL_API_KEY}"
            )
            context = browser.contexts[0]
            page = context.pages[0] if context.pages else context.new_page()
            page.goto("https://example.com")
            page.click("a")
            page.wait_for_load_state("domcontentloaded")
            print(f"Landed on {page.url}")
            browser.close()
    finally:
        client.sessions.release(session.id)
        print("Released")
    return session.id


def all_logs(session_id: str):
    offset = 0
    while True:
        page = client.sessions.logs(session_id, limit=100, offset=offset)
        yield from page.events
        if not page.has_more:
            return
        offset += len(page.events)


def fetch_recording(session_id: str, attempts: int = 10) -> list:
    for _ in range(attempts):
        events = client.sessions.events(session_id)
        if events:
            return events
        time.sleep(3)
    return []


def main():
    print("Steel session observability (Python)")
    print("=" * 60)

    if STEEL_API_KEY == "your-steel-api-key-here":
        print("WARNING: Set STEEL_API_KEY in .env before running.")
        print("   Get your API key at: https://app.steel.dev/settings/api-keys")
        sys.exit(1)

    session_id = run_job()

    counts = Counter(event.type for event in all_logs(session_id))
    print("\nLog events by type:")
    for kind, n in counts.most_common():
        print(f"  {n:>5}  {kind}")

    recording = fetch_recording(session_id)
    if recording:
        RECORDING_PATH.write_text(json.dumps(recording))
        print(f"\nWrote {len(recording)} rrweb events to {RECORDING_PATH.name}")
    else:
        print("\nRecording not ready yet. Run sessions.events() again in a minute.")


if __name__ == "__main__":
    main()
