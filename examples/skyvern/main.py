"""
Run a Skyvern task inside a Steel cloud browser over CDP.
https://github.com/steel-dev/steel-cookbook/tree/main/examples/skyvern
"""

import asyncio
import json
import os
import sys

from dotenv import load_dotenv
from skyvern import Skyvern
from skyvern.schemas.llm import LLMConfig
from steel import Steel

load_dotenv()

STEEL_API_KEY = os.getenv("STEEL_API_KEY") or "your-steel-api-key-here"
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY") or "your-anthropic-api-key-here"

TASK = os.getenv("TASK") or (
    "Go to https://news.ycombinator.com, click the 'past' link in the top bar, "
    "and return the top 3 stories with their title, points, and link."
)

SCHEMA = {
    "type": "object",
    "properties": {
        "stories": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "title": {"type": "string"},
                    "points": {"type": "integer"},
                    "url": {"type": "string"},
                },
            },
        }
    },
}


async def main() -> None:
    if STEEL_API_KEY == "your-steel-api-key-here":
        print("Set STEEL_API_KEY in .env (https://app.steel.dev/settings/api-keys)")
        sys.exit(1)
    if ANTHROPIC_API_KEY == "your-anthropic-api-key-here":
        print("Set ANTHROPIC_API_KEY in .env (https://console.anthropic.com/)")
        sys.exit(1)

    skyvern = Skyvern.local(
        llm_config=LLMConfig(
            model_name="anthropic/claude-sonnet-5-5",
            required_env_vars=["ANTHROPIC_API_KEY"],
            supports_vision=True,
            add_assistant_prefix=False,
        ),
        use_in_memory_db=True,
    )

    steel = Steel(steel_api_key=STEEL_API_KEY)
    session = steel.sessions.create()
    print(f"Session: {session.session_viewer_url}")

    try:
        run = await skyvern.run_task(
            prompt=TASK,
            browser_address=f"{session.websocket_url}&apiKey={STEEL_API_KEY}",
            data_extraction_schema=SCHEMA,
            max_steps=10,
            wait_for_completion=True,
        )
        print(f"\nStatus: {run.status}")
        print(json.dumps(run.output, indent=2, default=str))
    finally:
        steel.sessions.release(session.id)
        print(f"Session released. Replay: {session.session_viewer_url}")


if __name__ == "__main__":
    asyncio.run(main())
