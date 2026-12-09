// https://github.com/steel-dev/steel-cookbook/tree/main/examples/claude-browser-use-ts

import "dotenv/config";
import Anthropic from "@anthropic-ai/sdk";
import {
  BetaAbstractBrowserToolset20260801,
  ToolError,
  type BetaBrowserNavigateResult,
  type BetaBrowserState,
  type BetaScreenshotResult,
  type BetaToolsetCallContext as Ctx,
} from "@anthropic-ai/sdk/helpers/beta/toolsets";
import type {
  BetaBrowserClickTarget,
  BetaBrowserCoordinateTarget,
  BetaBrowserStateTabEntry,
} from "@anthropic-ai/sdk/resources/beta";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import { Steel } from "steel-sdk";

const STEEL_API_KEY = process.env.STEEL_API_KEY || "your-steel-api-key-here";
const ANTHROPIC_API_KEY =
  process.env.ANTHROPIC_API_KEY || "your-anthropic-api-key-here";
const TASK =
  process.env.TASK ||
  "Go to https://news.ycombinator.com and tell me the titles of the top 3 stories.";
const MAX_STEPS = 15;
const VIEWPORT = { width: 1280, height: 800 };

const SNAPSHOT_JS = `({ interactiveOnly, all, rootRef, maxDepth }) => {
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
    || el.innerText || el.value || el.getAttribute('title') || '').replace(/\\s+/g, ' ').trim().slice(0, 100);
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
  return lines.join('\\n');
}`;

const KEY_NAMES: Record<string, string> = {
  ctrl: "Control",
  control: "Control",
  cmd: "Meta",
  meta: "Meta",
  super: "Meta",
  alt: "Alt",
  option: "Alt",
  shift: "Shift",
  enter: "Enter",
  return: "Enter",
  esc: "Escape",
  escape: "Escape",
  tab: "Tab",
  space: " ",
  backspace: "Backspace",
  delete: "Delete",
  home: "Home",
  end: "End",
  pageup: "PageUp",
  pagedown: "PageDown",
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
  arrowup: "ArrowUp",
  arrowdown: "ArrowDown",
  arrowleft: "ArrowLeft",
  arrowright: "ArrowRight",
};

function toPlaywrightKey(chord: string): string {
  return chord
    .split("+")
    .map((part) => KEY_NAMES[part.toLowerCase()] ?? part)
    .join("+");
}

class SteelBrowser extends BetaAbstractBrowserToolset20260801 {
  private tabIds = new WeakMap<Page, string>();
  private nextTab = 1;
  private active!: Page;
  private opened: string[] = [];

  constructor(private context: BrowserContext) {
    super({ browserState: () => this.snapshotState() });
    for (const page of context.pages()) this.track(page);
    this.active = context.pages()[0];
    context.on("page", (page) => {
      this.opened.push(this.track(page));
      this.active = page;
    });
  }

  private track(page: Page): string {
    let id = this.tabIds.get(page);
    if (!id) {
      id = `tab-${this.nextTab++}`;
      this.tabIds.set(page, id);
      page.on("dialog", (dialog) => dialog.dismiss().catch(() => {}));
      page.setViewportSize(VIEWPORT).catch(() => {});
    }
    return id;
  }

  private async entry(page: Page): Promise<BetaBrowserStateTabEntry> {
    return {
      tab_id: this.track(page),
      title: (await page.title().catch(() => "")).slice(0, 200),
      url: page.url(),
      active: page === this.active,
    };
  }

  private async snapshotState(): Promise<BetaBrowserState> {
    const pages = this.context.pages();
    if (!pages.includes(this.active) && pages.length) this.active = pages[0];
    const tabs = await Promise.all(pages.map((page) => this.entry(page)));
    const changes = this.opened
      .filter((id) => tabs.some((tab) => tab.tab_id === id))
      .map((tab_id) => ({ type: "tab_opened" as const, tab_id }));
    this.opened = [];
    return changes.length ? { tabs, state_changes: changes } : { tabs };
  }

  private page(tabId?: string | null): Page {
    if (!tabId) return this.active;
    const page = this.context.pages().find((p) => this.tabIds.get(p) === tabId);
    if (!page) throw new ToolError(`No open tab with id ${tabId}.`);
    return page;
  }

  private async locate(page: Page, ref: string) {
    const locator = page.locator(`[data-claude-ref="${ref}"]`);
    if ((await locator.count()) === 0) {
      throw new ToolError(
        `${ref} is stale or not found on the current page. Re-read the page to get fresh references.`,
      );
    }
    return locator.first();
  }

  private async point(page: Page, target: BetaBrowserClickTarget) {
    if (target.type === "coordinate") return { x: target.x, y: target.y };
    const locator = await this.locate(page, target.ref);
    await locator.scrollIntoViewIfNeeded();
    const box = await locator.boundingBox();
    if (!box) throw new ToolError(`${target.ref} has no visible box to click.`);
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  }

  private async click(
    input: { target: BetaBrowserClickTarget; modifiers?: string | null; tab_id?: string | null },
    button: "left" | "right" | "middle",
    clickCount: number,
  ) {
    const page = this.page(input.tab_id);
    const { x, y } = await this.point(page, input.target);
    const held = input.modifiers ? toPlaywrightKey(input.modifiers).split("+") : [];
    for (const key of held) await page.keyboard.down(key);
    await page.mouse.click(x, y, { button, clickCount });
    for (const key of held.reverse()) await page.keyboard.up(key);
    await page.waitForLoadState("domcontentloaded").catch(() => {});
  }

  private async move(page: Page, target: BetaBrowserCoordinateTarget) {
    await page.mouse.move(target.x, target.y);
  }

  private async snapshot(page: Page, args: object): Promise<string> {
    const text = await page.evaluate(`(${SNAPSHOT_JS})(${JSON.stringify(args)})`);
    if (text === null) throw new ToolError("That ref is not on the current page.");
    return String(text);
  }

  protected override async navigate(_: Ctx, input: { url: string; tab_id?: string | null }): Promise<BetaBrowserNavigateResult> {
    const page = this.page(input.tab_id);
    let response = null;
    if (input.url === "back") response = await page.goBack();
    else if (input.url === "forward") response = await page.goForward();
    else if (input.url === "reload") response = await page.reload();
    else {
      const url = /^[a-z][a-z0-9+.-]*:/i.test(input.url) ? input.url : `https://${input.url}`;
      const protocol = URL.parse(url)?.protocol;
      if (protocol !== "http:" && protocol !== "https:" && url !== "about:blank") {
        throw new ToolError(`Refused: only http and https URLs can be opened.`);
      }
      response = await page.goto(url, { waitUntil: "domcontentloaded" });
    }
    return { url: page.url(), title: await page.title(), status: response?.status() };
  }

  protected override async screenshot(_: Ctx, input: { tab_id?: string | null }): Promise<BetaScreenshotResult> {
    const png = await this.page(input.tab_id).screenshot();
    return { data: png.toString("base64"), mediaType: "image/png" };
  }

  protected override async zoom(_: Ctx, input: { region: number[]; tab_id?: string | null }): Promise<BetaScreenshotResult> {
    const [x0, y0, x1, y1] = input.region;
    const png = await this.page(input.tab_id).screenshot({
      clip: { x: x0, y: y0, width: Math.max(1, x1 - x0), height: Math.max(1, y1 - y0) },
    });
    return { data: png.toString("base64"), mediaType: "image/png" };
  }

  protected override left_click(_: Ctx, input: Parameters<SteelBrowser["click"]>[0]) {
    return this.click(input, "left", 1);
  }

  protected override right_click(_: Ctx, input: Parameters<SteelBrowser["click"]>[0]) {
    return this.click(input, "right", 1);
  }

  protected override middle_click(_: Ctx, input: Parameters<SteelBrowser["click"]>[0]) {
    return this.click(input, "middle", 1);
  }

  protected override double_click(_: Ctx, input: Parameters<SteelBrowser["click"]>[0]) {
    return this.click(input, "left", 2);
  }

  protected override triple_click(_: Ctx, input: Parameters<SteelBrowser["click"]>[0]) {
    return this.click(input, "left", 3);
  }

  protected override async hover(_: Ctx, input: { target: BetaBrowserClickTarget; tab_id?: string | null }) {
    const page = this.page(input.tab_id);
    const { x, y } = await this.point(page, input.target);
    await page.mouse.move(x, y);
  }

  protected override async mouse_move(_: Ctx, input: { target: BetaBrowserCoordinateTarget; tab_id?: string | null }) {
    await this.move(this.page(input.tab_id), input.target);
  }

  protected override async left_mouse_down(_: Ctx, input: { target: BetaBrowserCoordinateTarget; tab_id?: string | null }) {
    const page = this.page(input.tab_id);
    await this.move(page, input.target);
    await page.mouse.down();
  }

  protected override async left_mouse_up(_: Ctx, input: { target: BetaBrowserCoordinateTarget; tab_id?: string | null }) {
    const page = this.page(input.tab_id);
    await this.move(page, input.target);
    await page.mouse.up();
  }

  protected override async left_click_drag(
    _: Ctx,
    input: { from: BetaBrowserCoordinateTarget; target: BetaBrowserCoordinateTarget; tab_id?: string | null },
  ) {
    const page = this.page(input.tab_id);
    await this.move(page, input.from);
    await page.mouse.down();
    await page.mouse.move(input.target.x, input.target.y, { steps: 10 });
    await page.mouse.up();
  }

  protected override async scroll(
    _: Ctx,
    input: { target: BetaBrowserCoordinateTarget; scroll_direction: string; scroll_amount?: number | null; tab_id?: string | null },
  ) {
    const page = this.page(input.tab_id);
    const delta = (input.scroll_amount ?? 3) * 100;
    await this.move(page, input.target);
    const dx = input.scroll_direction === "left" ? -delta : input.scroll_direction === "right" ? delta : 0;
    const dy = input.scroll_direction === "up" ? -delta : input.scroll_direction === "down" ? delta : 0;
    await page.mouse.wheel(dx, dy);
  }

  protected override async scroll_to(_: Ctx, input: { target: { ref: string }; tab_id?: string | null }) {
    const locator = await this.locate(this.page(input.tab_id), input.target.ref);
    await locator.scrollIntoViewIfNeeded();
  }

  protected override async type_(_: Ctx, input: { text: string; tab_id?: string | null }) {
    await this.page(input.tab_id).keyboard.type(input.text);
  }

  protected override async key(_: Ctx, input: { text: string; repeat?: number | null; tab_id?: string | null }) {
    const page = this.page(input.tab_id);
    for (let i = 0; i < (input.repeat ?? 1); i++) {
      for (const chord of input.text.split(" ")) await page.keyboard.press(toPlaywrightKey(chord));
    }
    await page.waitForLoadState("domcontentloaded").catch(() => {});
  }

  protected override async hold_key(_: Ctx, input: { text: string; duration: number; tab_id?: string | null }) {
    const page = this.page(input.tab_id);
    const keys = toPlaywrightKey(input.text).split("+");
    for (const key of keys) await page.keyboard.down(key);
    await page.waitForTimeout(input.duration * 1000);
    for (const key of keys.reverse()) await page.keyboard.up(key);
  }

  protected override async wait(_: Ctx, input: { duration: number; tab_id?: string | null }) {
    await this.page(input.tab_id).waitForTimeout(input.duration * 1000);
  }

  protected override async form_input(
    _: Ctx,
    input: { target: { ref: string }; value: string | number | boolean; tab_id?: string | null },
  ) {
    const locator = await this.locate(this.page(input.tab_id), input.target.ref);
    if (typeof input.value === "boolean") return void (await locator.setChecked(input.value));
    const tag = await locator.evaluate((el) => el.tagName);
    if (tag === "SELECT") {
      const value = String(input.value);
      await locator.selectOption(value).catch(() => locator.selectOption({ label: value }));
    } else {
      await locator.fill(String(input.value));
    }
  }

  protected override async read_page(
    _: Ctx,
    input: { filter?: string | null; depth?: number | null; ref?: string | null; tab_id?: string | null },
  ) {
    const text = await this.snapshot(this.page(input.tab_id), {
      interactiveOnly: input.filter === "interactive",
      all: input.filter === "all",
      rootRef: input.ref ?? null,
      maxDepth: input.depth ?? 15,
    });
    return text.length > 50_000
      ? `${text.slice(0, 50_000)}\n[truncated at 50,000 characters; narrow with depth or ref]`
      : text;
  }

  protected override async find(_: Ctx, input: { query: string; tab_id?: string | null }) {
    const lines = (
      await this.snapshot(this.page(input.tab_id), { interactiveOnly: false, all: true, rootRef: null, maxDepth: 50 })
    ).split("\n");
    const words = input.query.toLowerCase().split(/\W+/).filter(Boolean);
    return lines
      .map((line) => ({ line: line.trim(), score: words.filter((w) => line.toLowerCase().includes(w)).length }))
      .filter((m) => m.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 20)
      .map((m) => m.line)
      .join("\n");
  }

  protected override async get_page_text(_: Ctx, input: { tab_id?: string | null }) {
    const text = await this.page(input.tab_id).evaluate(() => document.body?.innerText ?? "");
    return text.slice(0, 50_000);
  }

  protected override async new_tab() {
    const page = await this.context.newPage();
    this.active = page;
    return this.entry(page);
  }

  protected override async list_tabs() {
    return Promise.all(this.context.pages().map((page) => this.entry(page)));
  }

  protected override async switch_tab(_: Ctx, input: { tab_id: string }) {
    this.active = this.page(input.tab_id);
    await this.active.bringToFront();
    return this.entry(this.active);
  }

  protected override async close_tab(_: Ctx, input: { tab_id: string }) {
    await this.page(input.tab_id).close();
  }
}

async function main() {
  if (STEEL_API_KEY === "your-steel-api-key-here" || ANTHROPIC_API_KEY === "your-anthropic-api-key-here") {
    console.error("Set STEEL_API_KEY and ANTHROPIC_API_KEY in .env (see .env.example).");
    process.exit(1);
  }

  const steel = new Steel({ steelAPIKey: STEEL_API_KEY });
  const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY });
  let session: Steel.Session | undefined;
  let browser: Browser | undefined;
  let tools: SteelBrowser | undefined;

  try {
    session = await steel.sessions.create({ dimensions: VIEWPORT });
    console.log(`Steel session: ${session.sessionViewerUrl}`);

    browser = await chromium.connectOverCDP(`${session.websocketUrl}&apiKey=${STEEL_API_KEY}`);
    const context = browser.contexts()[0];
    if (context.pages().length === 0) await context.newPage();
    tools = new SteelBrowser(context);

    console.log(`Task: ${TASK}\n`);
    const runner = client.beta.messages.toolRunner({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      max_iterations: MAX_STEPS,
      tools: [tools],
      messages: [{ role: "user", content: TASK }],
    });

    for await (const message of runner) {
      for (const block of message.content) {
        if (block.type === "text" && block.text.trim()) console.log(`Claude: ${block.text.trim()}\n`);
        if (block.type === "tool_use") console.log(`  ${block.name} ${JSON.stringify(block.input)}`);
      }
      if (message.stop_reason === "refusal") {
        console.log("Claude declined the task.");
        break;
      }
    }
  } finally {
    await tools?.close();
    await browser?.close().catch(() => {});
    if (session) {
      await steel.sessions.release(session.id);
      console.log("Session released.");
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
