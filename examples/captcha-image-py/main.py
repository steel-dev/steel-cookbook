"""
Solve an image captcha on a Steel session with captchas.solve_image() and XPath selectors.
https://github.com/steel-dev/steel-cookbook/tree/main/examples/captcha-image-py
"""

import os
import sys

from dotenv import load_dotenv
from playwright.sync_api import sync_playwright
from steel import Steel

load_dotenv()

STEEL_API_KEY = os.getenv("STEEL_API_KEY") or "your-steel-api-key-here"
CAPTCHA_URL = os.getenv("CAPTCHA_URL") or "https://2captcha.com/demo/normal"
IMAGE_XPATH = os.getenv("IMAGE_XPATH") or "//img[contains(@class, 'captchaImage')]"
INPUT_XPATH = os.getenv("INPUT_XPATH") or "//input[@id='simple-captcha-field']"

client = Steel(steel_api_key=STEEL_API_KEY)


def main():
    print("Steel image captcha (Python)")
    print("=" * 60)

    if STEEL_API_KEY == "your-steel-api-key-here":
        print("WARNING: Set STEEL_API_KEY in .env before running.")
        print("   Get your API key at: https://app.steel.dev/settings/api-keys")
        sys.exit(1)

    session = client.sessions.create(solve_captcha=True)
    print(f"Session {session.id}")
    print(f"Watch it: {session.session_viewer_url}")

    try:
        with sync_playwright() as p:
            browser = p.chromium.connect_over_cdp(
                f"{session.websocket_url}&apiKey={STEEL_API_KEY}"
            )
            context = browser.contexts[0]
            page = context.pages[0] if context.pages else context.new_page()
            page.goto(CAPTCHA_URL)
            image = page.locator(f"xpath={IMAGE_XPATH}")
            field = page.locator(f"xpath={INPUT_XPATH}")
            image.wait_for()
            field.wait_for()

            before = field.input_value()
            result = client.sessions.captchas.solve_image(
                session.id,
                image_x_path=IMAGE_XPATH,
                input_x_path=INPUT_XPATH,
                url=page.url,
            )
            after = before
            for _ in range(30):
                page.wait_for_timeout(2000)
                after = field.input_value()
                if after != before:
                    break

            print(f"Solver says success={result.success}")
            print(f"Field before: {before!r}  after: {after!r}")
            if not result.success or after == before:
                print("Nothing typed. Check IMAGE_XPATH and INPUT_XPATH against the page.")
            browser.close()
    finally:
        client.sessions.release(session.id)
        print("Released")


if __name__ == "__main__":
    main()
