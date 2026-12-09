"""
Natural-language browser steps using Notte with Steel browsers.
https://github.com/steel-dev/steel-cookbook/tree/main/examples/notte
"""

import os
import sys
import time

from dotenv import load_dotenv
from pydantic import BaseModel
from steel import Steel

load_dotenv()

STEEL_API_KEY = os.getenv("STEEL_API_KEY") or "your-steel-api-key-here"
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY") or "your-anthropic-api-key-here"
MODEL = os.getenv("NOTTE_LLM_MODEL") or "claude-haiku-5-5"

START_URL = os.getenv("START_URL") or "https://en.wikipedia.org"
STEPS = [
    'type "machine learning" in the search box',
    "submit the search",
]
EXTRACT = "Summarize the article: its title and the first two sentences of the intro."

os.environ.setdefault("NOTTE_ACT_DECIDER", "llm")
os.environ.setdefault("NOTTE_LLM_BASE_URL", "https://api.anthropic.com/v1")
os.environ.setdefault("NOTTE_LLM_API_KEY", ANTHROPIC_API_KEY)
os.environ.setdefault("NOTTE_LLM_MODEL", MODEL)

import notte


class Article(BaseModel):
    title: str
    summary: str


def main():
    print("Steel + Notte Assistant")
    print("=" * 60)

    if STEEL_API_KEY == "your-steel-api-key-here":
        print("WARNING: Please set STEEL_API_KEY in .env")
        print("   Get your API key at: https://app.steel.dev/settings/api-keys")
        sys.exit(1)

    if ANTHROPIC_API_KEY == "your-anthropic-api-key-here":
        print("WARNING: Please set ANTHROPIC_API_KEY in .env")
        print("   Get your API key at: https://console.anthropic.com/")
        sys.exit(1)

    print("\nStarting Steel browser session...")
    client = Steel(steel_api_key=STEEL_API_KEY)
    session = client.sessions.create()
    print(
        f"\033[1;93mSteel Session created!\033[0m\n"
        f"View session at \033[1;37m{session.session_viewer_url}\033[0m\n"
    )

    cdp_url = f"{session.websocket_url}&apiKey={STEEL_API_KEY}"
    start_time = time.time()

    try:
        with notte.Session(cdp_url=cdp_url) as page:
            page.execute(type="goto", url=START_URL)
            print(f"Opened {START_URL}")

            for step in STEPS:
                result = page.act(step)
                print(f"[{result.status}] {step} -> {result.message or result.operation}")

            article = page.scrape(instructions=EXTRACT, response_format=Article)

        print("\n" + "=" * 60)
        print("TASK EXECUTION COMPLETED")
        print("=" * 60)
        print(f"Duration: {time.time() - start_time:.1f} seconds")
        print(f"Title: {article.title}")
        print(f"Summary:\n{article.summary}")
        print("=" * 60)
    finally:
        print("Releasing Steel session...")
        client.sessions.release(session.id)
        print(f"Session completed. View replay at {session.session_viewer_url}")
        print("Done!")


if __name__ == "__main__":
    main()
