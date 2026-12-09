"""
Read a page and act on it through snapshot refs with Steel's browser commands.
https://github.com/steel-dev/steel-cookbook/tree/main/examples/browser-commands-py
"""

import os
import sys
from dotenv import load_dotenv
from steel import Steel

load_dotenv()

STEEL_API_KEY = os.getenv("STEEL_API_KEY") or "your-steel-api-key-here"

TARGET_URL = os.getenv("TARGET_URL") or "https://example.com"

client = Steel(
    steel_api_key=STEEL_API_KEY,
)


def run(session_id: str, *commands: dict):
    response = client.sessions.commands(session_id, commands=list(commands))
    for result in response.results:
        if not result.ok:
            raise RuntimeError(f"{result.command} failed: {result.error}")
    return response


def main():
    print("Steel Browser Commands (Python)")
    print("=" * 60)

    if STEEL_API_KEY == "your-steel-api-key-here":
        print("WARNING: Set STEEL_API_KEY in .env before running.")
        print("   Get your API key at: https://app.steel.dev/settings/api-keys")
        sys.exit(1)

    session = client.sessions.create()
    print(f"Session: {session.session_viewer_url}")

    try:
        response = run(
            session.id,
            {"command": "tab", "action": "new", "url": TARGET_URL},
            {"command": "snapshot", "interactive": True},
        )
        snapshot = response.results[-1].snapshot or ""
        print("\n--- Snapshot ---")
        print(snapshot)

        response = run(session.id, {"command": "find", "target": {"role": "link"}})
        matches = response.results[0].matches or []
        if not matches:
            print("\nNo links on the page. Nothing to click.")
            return

        ref = matches[0].ref
        print(f"\nFound {len(matches)} links. First: {matches[0].name!r} ({ref})")
        response = run(
            session.id,
            {"command": "click", "target": ref},
            {"command": "wait", "load": "load"},
            {"command": "get", "what": "title"},
            {"command": "get", "what": "url"},
        )
        title, url = response.results[-2].value, response.results[-1].value
        print(f"Landed on: {title}")
        print(f"URL: {url}")
        print(f"Effect: {response.effect}")
    finally:
        client.sessions.release(session.id)
        print("\nSession released")


if __name__ == "__main__":
    main()
