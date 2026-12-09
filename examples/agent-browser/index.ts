/*
 * Drive a Steel cloud browser with Vercel Labs agent-browser over CDP.
 * https://github.com/steel-dev/steel-cookbook/tree/main/examples/agent-browser
 */

import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import dotenv from "dotenv";
import Steel from "steel-sdk";

dotenv.config();

const exec = promisify(execFile);

const STEEL_API_KEY = process.env.STEEL_API_KEY || "your-steel-api-key-here";
const TARGET_URL = process.env.TARGET_URL || "https://news.ycombinator.com";

const BIN = path.join(__dirname, "node_modules", ".bin", "agent-browser");

async function ab(session: string, ...args: string[]): Promise<string> {
  const { stdout } = await exec(BIN, ["--session", session, ...args], {
    maxBuffer: 10 * 1024 * 1024,
  });
  return stdout.trim();
}

async function main() {
  if (STEEL_API_KEY === "your-steel-api-key-here") {
    console.error("Set STEEL_API_KEY in .env (https://app.steel.dev/settings/api-keys)");
    process.exit(1);
  }

  const client = new Steel({ steelAPIKey: STEEL_API_KEY });
  const session = await client.sessions.create();
  console.log(`Session: ${session.sessionViewerUrl}`);

  const name = `steel-${session.id}`;
  const cdpUrl = `${session.websocketUrl}&apiKey=${STEEL_API_KEY}`;

  try {
    await ab(name, "connect", cdpUrl);
    console.log("agent-browser attached to Steel");

    await ab(name, "open", TARGET_URL);
    console.log(`Title: ${await ab(name, "get", "title")}`);

    const snapshot = await ab(name, "snapshot", "-i", "-c");
    console.log("\nInteractive snapshot (first 30 lines):");
    console.log(snapshot.split("\n").slice(0, 30).join("\n"));

    const titles = await ab(
      name,
      "eval",
      "JSON.stringify([...document.querySelectorAll('.titleline > a')].slice(0, 5).map(a => a.textContent))",
    );
    console.log("\nTop stories:");
    const list: string[] = JSON.parse(JSON.parse(titles));
    list.forEach((t, i) => console.log(`${i + 1}. ${t}`));
  } finally {
    await ab(name, "close").catch(() => {});
    await client.sessions.release(session.id);
    console.log("Session released");
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
