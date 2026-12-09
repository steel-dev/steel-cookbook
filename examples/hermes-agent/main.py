"""
Point Hermes Agent's browser toolset at a Steel cloud browser.
https://github.com/steel-dev/steel-cookbook/tree/main/examples/hermes-agent
"""

import os
import sys

from dotenv import load_dotenv
from run_agent import AIAgent
from steel import Steel

load_dotenv()

STEEL_API_KEY = os.getenv("STEEL_API_KEY") or "your-steel-api-key-here"
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY") or "your-anthropic-api-key-here"

TASK = os.getenv("TASK") or (
    "Open https://github.com/trending?since=daily and list the top 3 repositories "
    "with their star counts and a one-line description of each."
)


def main() -> None:
    if STEEL_API_KEY == "your-steel-api-key-here":
        print("Set STEEL_API_KEY in .env (https://app.steel.dev/settings/api-keys)")
        sys.exit(1)
    if ANTHROPIC_API_KEY == "your-anthropic-api-key-here":
        print("Set ANTHROPIC_API_KEY in .env (https://console.anthropic.com/)")
        sys.exit(1)

    steel = Steel(steel_api_key=STEEL_API_KEY)
    session = steel.sessions.create()
    print(f"Session: {session.session_viewer_url}")

    os.environ["BROWSER_CDP_URL"] = (
        f"wss://connect.steel.dev/?apiKey={STEEL_API_KEY}&sessionId={session.id}"
    )

    try:
        agent = AIAgent(
            provider="anthropic",
            api_key=ANTHROPIC_API_KEY,
            model="claude-sonnet-5-5",
            enabled_toolsets=["browser"],
            max_iterations=20,
            quiet_mode=True,
        )
        print(agent.chat(TASK))
    finally:
        steel.sessions.release(session.id)
        print(f"Session released. Replay: {session.session_viewer_url}")


if __name__ == "__main__":
    main()
