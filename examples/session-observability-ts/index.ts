/*
 * Run a short Playwright job on Steel, release it, then pull browser logs and rrweb events for the run.
 * https://github.com/steel-dev/steel-cookbook/tree/main/examples/session-observability-ts
 */

import { writeFileSync } from "fs";
import { chromium } from "playwright";
import Steel from "steel-sdk";
import dotenv from "dotenv";

dotenv.config();

const STEEL_API_KEY = process.env.STEEL_API_KEY || "your-steel-api-key-here";

const client = new Steel({ steelAPIKey: STEEL_API_KEY });

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function runJob(): Promise<string> {
  const session = await client.sessions.create({ headless: true });
  console.log(`Session ${session.id}`);
  console.log(`Live view: ${session.sessionViewerUrl}`);

  const browser = await chromium.connectOverCDP(
    `${session.websocketUrl}&apiKey=${STEEL_API_KEY}`
  );
  try {
    const context = browser.contexts()[0];
    const page = context.pages()[0] ?? (await context.newPage());
    await page.goto("https://news.ycombinator.com");
    await page.click("a:has-text('new')");
    await page.waitForLoadState("domcontentloaded");
    console.log(`Visited: ${await page.title()}`);
  } finally {
    await browser.close();
    await client.sessions.release(session.id);
    console.log("Session released");
  }
  return session.id;
}

async function printLogs(sessionId: string) {
  const logs = await client.sessions.logs(sessionId, { limit: 20 });
  console.log(`\nBrowser logs: ${logs.total} total, showing ${logs.events.length}`);
  for (const event of logs.events) {
    console.log(`  ${event.timestamp}  ${event.type.padEnd(18)} ${event.log.slice(0, 80)}`);
  }
}

async function saveEvents(sessionId: string) {
  for (let attempt = 1; attempt <= 10; attempt++) {
    const events = await client.sessions.events(sessionId);
    if (events.length > 0) {
      writeFileSync("events.json", JSON.stringify(events));
      console.log(`\nSaved ${events.length} rrweb events to events.json`);
      return;
    }
    await sleep(3000);
  }
  console.log("\nNo rrweb events yet. The recording may still be processing.");
}

async function main() {
  console.log("Steel session observability (TypeScript)");
  console.log("=".repeat(60));

  if (STEEL_API_KEY === "your-steel-api-key-here") {
    console.warn("WARNING: Set STEEL_API_KEY in .env before running.");
    console.warn("   Get your API key at: https://app.steel.dev/settings/api-keys");
    throw new Error("Set STEEL_API_KEY");
  }

  const sessionId = await runJob();
  await printLogs(sessionId);
  await saveEvents(sessionId);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("An error occurred:", error);
    process.exit(1);
  });
