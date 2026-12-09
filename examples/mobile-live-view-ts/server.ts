// https://github.com/steel-dev/steel-cookbook/tree/main/examples/mobile-live-view-ts

import "dotenv/config";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type CDPSession, type Page } from "playwright";
import { Steel } from "steel-sdk";
import { WebSocketServer } from "ws";

type NormalizedPoint = { id: number; x: number; y: number };
type InputMessage =
  | { type: "touch"; phase: "start" | "move" | "end" | "cancel"; points: NormalizedPoint[] }
  | { type: "text"; text: string }
  | { type: "key"; key: "Enter" | "Backspace" };

type StreamCredentials = { whepUrl: string; token: string; expiresAt: string };
type LayoutMetrics = {
  cssVisualViewport?: { clientWidth: number; clientHeight: number };
  cssLayoutViewport?: { clientWidth: number; clientHeight: number };
};

const apiKey = process.env.STEEL_API_KEY;
const apiUrl = (process.env.STEEL_API_URL ?? "https://api.steel.dev").replace(/\/$/, "");
const port = Number(process.env.PORT ?? 3000);
const client = new Steel({ steelAPIKey: apiKey, baseURL: apiUrl });
const pageHtml = await readFile(fileURLToPath(new URL("./index.html", import.meta.url)));

if (!apiKey) {
  throw new Error("Set STEEL_API_KEY in .env before starting this recipe.");
}

let session: Awaited<ReturnType<typeof client.sessions.create>> | undefined;
let browser: Browser | undefined;
let page: Page | undefined;
let cdp: CDPSession | undefined;
let closing = false;

async function attachInputTarget(nextPage: Page) {
  await cdp?.detach().catch(() => undefined);
  page = nextPage;
  cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
}

async function viewport() {
  if (!cdp) throw new Error("CDP input target is not ready");
  const metrics = await cdp.send("Page.getLayoutMetrics") as LayoutMetrics;
  const viewport = metrics.cssVisualViewport ?? metrics.cssLayoutViewport;
  if (!viewport) throw new Error("Chrome did not report a CSS viewport");
  return viewport;
}

function parseMessage(raw: string): InputMessage | null {
  try {
    const message = JSON.parse(raw) as InputMessage;
    if (message.type === "text") return typeof message.text === "string" ? message : null;
    if (message.type === "key") return message.key === "Enter" || message.key === "Backspace" ? message : null;
    if (message.type !== "touch" || !["start", "move", "end", "cancel"].includes(message.phase)) return null;
    if (!Array.isArray(message.points) || !message.points.every((point) => Number.isInteger(point.id) && Number.isFinite(point.x) && Number.isFinite(point.y) && point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1)) return null;
    return message;
  } catch {
    return null;
  }
}

async function dispatchInput(message: InputMessage) {
  if (!cdp) throw new Error("CDP input target is not ready");
  if (message.type === "text") {
    await cdp.send("Input.insertText", { text: message.text });
    return;
  }
  if (message.type === "key") {
    await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: message.key, code: message.key });
    await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: message.key, code: message.key });
    return;
  }

  const { clientWidth, clientHeight } = await viewport();
  await cdp.send("Input.dispatchTouchEvent", {
    type: ({
      start: "touchStart",
      move: "touchMove",
      end: "touchEnd",
      cancel: "touchCancel",
    } as const)[message.phase],
    touchPoints: message.points.map((point) => ({
      id: point.id,
      x: point.x * clientWidth,
      y: point.y * clientHeight,
    })),
  });
}

async function createStreamCredentials(): Promise<StreamCredentials> {
  if (!session) throw new Error("Steel session is not ready");
  // Replace this request with client.sessions.liveStream(session.id) when that SDK method is released.
  const response = await fetch(`${apiUrl}/v1/sessions/${session.id}/live-stream`, {
    method: "POST",
    headers: { "steel-api-key": apiKey! },
  });
  if (!response.ok) throw new Error(`Live stream request failed with ${response.status}: ${await response.text()}`);
  return await response.json() as StreamCredentials;
}

async function start() {
  session = await client.sessions.create({
    timeout: 900_000,
    deviceConfig: { device: "mobile" },
    // Streams only the phone-sized page, without Chrome's UI, so the video frame is the viewport.
    fullscreen: true,
  });
  browser = await chromium.connectOverCDP(`${session.websocketUrl}&apiKey=${apiKey}`);
  const context = browser.contexts()[0];
  const firstPage = context.pages()[0];
  if (!firstPage) throw new Error("Steel did not provide an initial page");
  await attachInputTarget(firstPage);
  context.on("page", (newPage) => void attachInputTarget(newPage));
  await firstPage.goto("https://www.w3schools.com/html/html_forms.asp");

  const server = createServer(async (request, response) => {
    if (request.url === "/") {
      response.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
      response.end(pageHtml);
      return;
    }
    if (request.url === "/stream" && request.method === "GET") {
      try {
        const credentials = await createStreamCredentials();
        response.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
        response.end(JSON.stringify(credentials));
      } catch (error) {
        response.writeHead(502, { "content-type": "application/json" });
        response.end(JSON.stringify({ error: error instanceof Error ? error.message : "Unable to start stream" }));
      }
      return;
    }
    response.writeHead(404).end();
  });

  const input = new WebSocketServer({ server, path: "/input" });
  input.on("connection", (socket) => {
    socket.on("message", (data) => {
      const message = parseMessage(data.toString());
      if (message) void dispatchInput(message).catch((error) => console.error("Input failed:", error));
    });
  });
  server.listen(port, () => console.log(`Open http://localhost:${port} on a phone or computer.`));
}

async function cleanup() {
  if (closing) return;
  closing = true;
  await cdp?.detach().catch(() => undefined);
  await browser?.close().catch(() => undefined);
  if (session) await client.sessions.release(session.id).catch(() => undefined);
}

process.on("SIGINT", () => void cleanup().finally(() => process.exit(0)));
process.on("SIGTERM", () => void cleanup().finally(() => process.exit(0)));

start().catch(async (error) => {
  console.error(error);
  await cleanup();
  process.exit(1);
});
