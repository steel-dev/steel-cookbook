"""
Pull the agent trace for a Steel session and group it by event type.
https://github.com/steel-dev/steel-cookbook/tree/main/examples/agent-traces-py
"""

import os
import sys
import time
from collections import Counter
from dotenv import load_dotenv
from steel import Steel

load_dotenv()

STEEL_API_KEY = os.getenv("STEEL_API_KEY") or "your-steel-api-key-here"

SESSION_ID = os.getenv("SESSION_ID")

client = Steel(
    steel_api_key=STEEL_API_KEY,
)


def make_some_history() -> str:
    session = client.sessions.create()
    print(f"Session: {session.session_viewer_url}")
    try:
        response = client.sessions.commands(
            session.id,
            commands=[
                {"command": "tab", "action": "new", "url": "https://httpbin.org/forms/post"},
                {"command": "fill", "target": {"label": "Telephone"}, "value": "555-0100"},
                {"command": "click", "target": {"label": "Small"}},
                {"command": "click", "target": {"label": "Onion"}},
                {"command": "click", "target": {"label": "Mushroom"}},
                {"command": "click", "target": {"role": "button", "name": "Submit order"}},
                {"command": "wait", "load": "load"},
            ],
        )
        print(f"Ran {response.ran} commands, state {response.state}")
        time.sleep(3)
    finally:
        client.sessions.release(session.id)
    return session.id


def read_trace(session_id: str) -> list[dict]:
    events: list[dict] = []
    offset = 0
    while True:
        page = client.sessions.agent_traces(session_id, limit=100, offset=offset)
        events.extend(page.events)
        if not page.has_more or not page.events:
            return events
        offset += len(page.events)


def main():
    print("Steel Agent Traces (Python)")
    print("=" * 60)

    if STEEL_API_KEY == "your-steel-api-key-here":
        print("WARNING: Set STEEL_API_KEY in .env before running.")
        print("   Get your API key at: https://app.steel.dev/settings/api-keys")
        sys.exit(1)

    session_id = SESSION_ID or make_some_history()

    events = read_trace(session_id)
    for _ in range(4):
        if events:
            break
        time.sleep(2)
        events = read_trace(session_id)

    kinds = Counter(str(e.get("type", "event")) for e in events)
    print(f"\n{len(events)} events for {session_id}")
    for kind, count in kinds.most_common():
        print(f"  {kind:<14} {count}")

    print("\n--- Timeline ---")
    for event in events:
        target = event.get("target") or {}
        detail = (event.get("navigation") or {}).get("url") or (
            f'{target.get("role") or target.get("tagName")} "{target.get("accessibleName", "")}"'
        )
        print(f'{event.get("timestamp", "")[11:23]} {event.get("type", "event"):<9} {detail}')


if __name__ == "__main__":
    main()
