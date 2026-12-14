# https://github.com/steel-dev/steel-cookbook/tree/main/examples/claude-browser-use-py

import base64
import json
import os
import re
import sys
from urllib.parse import urlsplit

from anthropic import Anthropic
from anthropic.tools import ToolError
from anthropic.tools.browser import (
    BetaAbstractBrowserToolset20260801,
    BetaBrowserNavigateResult,
    BetaBrowserState,
    BetaScreenshotResult,
)
from dotenv import load_dotenv
from playwright.sync_api import BrowserContext, Page, sync_playwright
from steel import Steel

load_dotenv()

STEEL_API_KEY = os.getenv("STEEL_API_KEY") or "your-steel-api-key-here"
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY") or "your-anthropic-api-key-here"
TASK = (
    os.getenv("TASK")
    or "Open https://en.wikipedia.org, type 'Bessemer process' into the search box, open the article, and quote its first sentence."
)
MAX_STEPS = 15
VIEWPORT = {"width": 1280, "height": 800}

SNAPSHOT_JS = r"""({ interactiveOnly, all, rootRef, maxDepth }) => {
  const INTERACTIVE = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=checkbox],[role=radio],[role=tab],[role=menuitem],[role=combobox],[role=textbox],[contenteditable=true]';
  const CONTENT = 'h1,h2,h3,h4,h5,h6,img[alt],label,nav,main,form,table,li,p';
  const TAGS = { A: 'link', BUTTON: 'button', SELECT: 'combobox', TEXTAREA: 'textbox', IMG: 'img', NAV: 'navigation', MAIN: 'main', FORM: 'form', TABLE: 'table', LI: 'listitem', P: 'paragraph', LABEL: 'label', SUMMARY: 'button' };
  const INPUTS = { checkbox: 'checkbox', radio: 'radio', submit: 'button', button: 'button' };
  window.__claudeRef = window.__claudeRef || 0;
  const root = rootRef ? document.querySelector('[data-claude-ref="' + rootRef + '"]') : document.body;
  if (!root) return null;
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    if (!r.width || !r.height || s.visibility === 'hidden' || s.display === 'none') return false;
    return all || (r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth);
  };
  const role = (el) => el.getAttribute('role') || TAGS[el.tagName]
    || (el.tagName === 'INPUT' ? INPUTS[el.type] || 'textbox' : /^H[1-6]$/.test(el.tagName) ? 'heading' : el.tagName.toLowerCase());
  const name = (el) => (el.getAttribute('aria-label') || el.getAttribute('alt') || el.getAttribute('placeholder')
    || el.innerText || el.value || el.getAttribute('title') || '').replace(/\s+/g, ' ').trim().slice(0, 100);
  const lines = [];
  const walk = (el, level) => {
    for (const child of el.children) {
      const hit = child.matches(INTERACTIVE) || (!interactiveOnly && child.matches(CONTENT));
      if (hit && level < maxDepth && visible(child)) {
        if (!child.dataset.claudeRef) child.dataset.claudeRef = 'ref_' + ++window.__claudeRef;
        lines.push('  '.repeat(level) + role(child) + ' "' + name(child) + '" [' + child.dataset.claudeRef + ']');
        walk(child, level + 1);
      } else {
        walk(child, level);
      }
    }
  };
  walk(root, 0);
  return lines.join('\n');
}"""

KEY_NAMES = {
    "ctrl": "Control",
    "control": "Control",
    "cmd": "Meta",
    "meta": "Meta",
    "super": "Meta",
    "alt": "Alt",
    "option": "Alt",
    "shift": "Shift",
    "enter": "Enter",
    "return": "Enter",
    "esc": "Escape",
    "escape": "Escape",
    "tab": "Tab",
    "space": " ",
    "backspace": "Backspace",
    "delete": "Delete",
    "home": "Home",
    "end": "End",
    "pageup": "PageUp",
    "pagedown": "PageDown",
    "up": "ArrowUp",
    "down": "ArrowDown",
    "left": "ArrowLeft",
    "right": "ArrowRight",
    "arrowup": "ArrowUp",
    "arrowdown": "ArrowDown",
    "arrowleft": "ArrowLeft",
    "arrowright": "ArrowRight",
}


def playwright_keys(chord: str) -> list[str]:
    return [KEY_NAMES.get(part.lower(), part) for part in chord.split("+")]


class SteelBrowser(BetaAbstractBrowserToolset20260801):
    def __init__(self, context: BrowserContext):
        super().__init__()
        self.context = context
        self.tab_ids: dict[Page, str] = {}
        self.opened: list[str] = []
        for page in context.pages:
            self._track(page)
        self.active = context.pages[0]
        context.on("page", self._on_page)

    def _on_page(self, page: Page) -> None:
        self.opened.append(self._track(page))
        self.active = page

    def _track(self, page: Page) -> str:
        if page not in self.tab_ids:
            self.tab_ids[page] = f"tab-{len(self.tab_ids) + 1}"
            page.on("dialog", lambda dialog: dialog.dismiss())
            page.set_viewport_size(VIEWPORT)
        return self.tab_ids[page]

    def _entry(self, page: Page) -> dict:
        return {
            "tab_id": self._track(page),
            "title": page.title()[:200],
            "url": page.url,
            "active": page is self.active,
        }

    def _browser_state(self, context) -> BetaBrowserState:
        pages = self.context.pages
        if pages and self.active not in pages:
            self.active = pages[0]
        tabs = [self._entry(page) for page in pages]
        open_ids = {tab["tab_id"] for tab in tabs}
        changes = [{"type": "tab_opened", "tab_id": i} for i in self.opened if i in open_ids]
        self.opened = []
        return BetaBrowserState(tabs=tabs, state_changes=changes)

    def _page(self, tab_id: str | None) -> Page:
        if not tab_id:
            return self.active
        for page, known in self.tab_ids.items():
            if known == tab_id and page in self.context.pages:
                return page
        raise ToolError(f"No open tab with id {tab_id}.")

    def _locate(self, page: Page, ref: str):
        locator = page.locator(f'[data-claude-ref="{ref}"]')
        if locator.count() == 0:
            raise ToolError(
                f"{ref} is stale or not found on the current page. Re-read the page to get fresh references."
            )
        return locator.first

    def _point(self, page: Page, target) -> tuple[float, float]:
        if target.type == "coordinate":
            return target.x, target.y
        locator = self._locate(page, target.ref)
        locator.scroll_into_view_if_needed()
        box = locator.bounding_box()
        if not box:
            raise ToolError(f"{target.ref} has no visible box to click.")
        return box["x"] + box["width"] / 2, box["y"] + box["height"] / 2

    def _click(self, input, button: str, count: int) -> None:
        page = self._page(input.tab_id)
        x, y = self._point(page, input.target)
        held = playwright_keys(input.modifiers) if getattr(input, "modifiers", None) else []
        for key in held:
            page.keyboard.down(key)
        page.mouse.click(x, y, button=button, click_count=count)
        for key in reversed(held):
            page.keyboard.up(key)
        page.wait_for_load_state("domcontentloaded")

    def _snapshot(self, page: Page, **args) -> str:
        text = page.evaluate(f"({SNAPSHOT_JS})({json.dumps(args)})")
        if text is None:
            raise ToolError("That ref is not on the current page.")
        return text

    def navigate(self, context, input) -> BetaBrowserNavigateResult:
        page = self._page(input.tab_id)
        history = {"back": page.go_back, "forward": page.go_forward, "reload": page.reload}
        if input.url in history:
            response = history[input.url]()
        else:
            url = input.url if re.match(r"[a-z][a-z0-9+.-]*:", input.url, re.I) else f"https://{input.url}"
            if urlsplit(url).scheme not in ("http", "https") and url != "about:blank":
                raise ToolError("Refused: only http and https URLs can be opened.")
            response = page.goto(url, wait_until="domcontentloaded")
        return BetaBrowserNavigateResult(
            url=page.url, title=page.title(), status=response.status if response else None
        )

    def screenshot(self, context, input) -> BetaScreenshotResult:
        return BetaScreenshotResult(data=_b64(self._page(input.tab_id).screenshot()))

    def zoom(self, context, input) -> BetaScreenshotResult:
        x0, y0, x1, y1 = input.region
        clip = {"x": x0, "y": y0, "width": max(1, x1 - x0), "height": max(1, y1 - y0)}
        return BetaScreenshotResult(data=_b64(self._page(input.tab_id).screenshot(clip=clip)))

    def left_click(self, context, input):
        self._click(input, "left", 1)

    def right_click(self, context, input):
        self._click(input, "right", 1)

    def middle_click(self, context, input):
        self._click(input, "middle", 1)

    def double_click(self, context, input):
        self._click(input, "left", 2)

    def triple_click(self, context, input):
        self._click(input, "left", 3)

    def hover(self, context, input):
        page = self._page(input.tab_id)
        page.mouse.move(*self._point(page, input.target))

    def mouse_move(self, context, input):
        self._page(input.tab_id).mouse.move(input.target.x, input.target.y)

    def left_mouse_down(self, context, input):
        page = self._page(input.tab_id)
        page.mouse.move(input.target.x, input.target.y)
        page.mouse.down()

    def left_mouse_up(self, context, input):
        page = self._page(input.tab_id)
        page.mouse.move(input.target.x, input.target.y)
        page.mouse.up()

    def left_click_drag(self, context, input):
        page = self._page(input.tab_id)
        page.mouse.move(input.from_.x, input.from_.y)
        page.mouse.down()
        page.mouse.move(input.target.x, input.target.y, steps=10)
        page.mouse.up()

    def scroll(self, context, input):
        page = self._page(input.tab_id)
        delta = (input.scroll_amount or 3) * 100
        dx = {"left": -delta, "right": delta}.get(input.scroll_direction, 0)
        dy = {"up": -delta, "down": delta}.get(input.scroll_direction, 0)
        page.mouse.move(input.target.x, input.target.y)
        page.mouse.wheel(dx, dy)

    def scroll_to(self, context, input):
        self._locate(self._page(input.tab_id), input.target.ref).scroll_into_view_if_needed()

    def type(self, context, input):
        self._page(input.tab_id).keyboard.type(input.text)

    def key(self, context, input):
        page = self._page(input.tab_id)
        for _ in range(input.repeat or 1):
            for chord in input.text.split(" "):
                page.keyboard.press("+".join(playwright_keys(chord)))
        page.wait_for_load_state("domcontentloaded")

    def hold_key(self, context, input):
        page = self._page(input.tab_id)
        keys = playwright_keys(input.text)
        for key in keys:
            page.keyboard.down(key)
        page.wait_for_timeout(input.duration * 1000)
        for key in reversed(keys):
            page.keyboard.up(key)

    def wait(self, context, input):
        self._page(input.tab_id).wait_for_timeout(input.duration * 1000)

    def form_input(self, context, input):
        locator = self._locate(self._page(input.tab_id), input.target.ref)
        if isinstance(input.value, bool):
            locator.set_checked(input.value)
        elif locator.evaluate("el => el.tagName") == "SELECT":
            value = str(input.value)
            try:
                locator.select_option(value=value)
            except Exception:
                locator.select_option(label=value)
        else:
            locator.fill(str(input.value))

    def read_page(self, context, input) -> str:
        text = self._snapshot(
            self._page(input.tab_id),
            interactiveOnly=input.filter == "interactive",
            all=input.filter == "all",
            rootRef=input.ref,
            maxDepth=input.depth or 15,
        )
        if len(text) > 50_000:
            return text[:50_000] + "\n[truncated at 50,000 characters; narrow with depth or ref]"
        return text

    def find(self, context, input) -> str:
        lines = self._snapshot(
            self._page(input.tab_id), interactiveOnly=False, all=True, rootRef=None, maxDepth=50
        ).splitlines()
        words = [w for w in re.split(r"\W+", input.query.lower()) if w]
        scored = [(sum(w in line.lower() for w in words), line.strip()) for line in lines]
        matches = sorted((m for m in scored if m[0]), key=lambda m: -m[0])[:20]
        return "\n".join(line for _, line in matches)

    def get_page_text(self, context, input) -> str:
        return self._page(input.tab_id).evaluate("() => document.body?.innerText ?? ''")[:50_000]

    def new_tab(self, context, input):
        page = self.context.new_page()
        self.active = page
        return self._entry(page)

    def list_tabs(self, context, input):
        return [self._entry(page) for page in self.context.pages]

    def switch_tab(self, context, input):
        self.active = self._page(input.tab_id)
        self.active.bring_to_front()
        return self._entry(self.active)

    def close_tab(self, context, input):
        self._page(input.tab_id).close()


def _b64(png: bytes) -> str:
    return base64.b64encode(png).decode()


def main() -> None:
    if "your-" in STEEL_API_KEY or "your-" in ANTHROPIC_API_KEY:
        sys.exit("Set STEEL_API_KEY and ANTHROPIC_API_KEY in .env (see .env.example).")

    steel = Steel(steel_api_key=STEEL_API_KEY)
    client = Anthropic(api_key=ANTHROPIC_API_KEY)
    session = steel.sessions.create(dimensions=VIEWPORT)
    print(f"Steel session: {session.session_viewer_url}")

    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.connect_over_cdp(
                f"{session.websocket_url}&apiKey={STEEL_API_KEY}"
            )
            context = browser.contexts[0]
            if not context.pages:
                context.new_page()

            with SteelBrowser(context) as tools:
                print(f"Task: {TASK}\n")
                runner = client.beta.messages.tool_runner(
                    model="claude-opus-5-5",
                    max_tokens=16000,
                    max_iterations=MAX_STEPS,
                    tools=[tools],
                    messages=[{"role": "user", "content": TASK}],
                )
                for message in runner:
                    for block in message.content:
                        if block.type == "text" and block.text.strip():
                            print(f"Claude: {block.text.strip()}\n")
                        elif block.type == "tool_use":
                            print(f"  {block.name} {json.dumps(block.input)}")
                    if message.stop_reason == "refusal":
                        print("Claude declined the task.")
                        break
            browser.close()
    finally:
        steel.sessions.release(session.id)
        print("Session released.")


if __name__ == "__main__":
    main()
