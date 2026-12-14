/*
 * Run an OpenClaw agent turn against a Steel cloud browser.
 * https://github.com/steel-dev/steel-cookbook/tree/main/examples/openclaw
 */

import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import dotenv from "dotenv";
import Steel from "steel-sdk";

dotenv.config();

const STEEL_API_KEY = process.env.STEEL_API_KEY || "your-steel-api-key-here";
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || "your-anthropic-api-key-here";

const TASK =
  process.env.TASK ||
  "Use the browser to open https://news.ycombinator.com and list the top 3 stories with their points.";

const BIN = path.join(__dirname, "node_modules", ".bin", "openclaw");

function runOpenClaw(env: NodeJS.ProcessEnv): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      BIN,
      ["agent", "--agent", "main", "--local", "--json", "--message", TASK],
      { env, stdio: ["ignore", "pipe", "inherit"] },
    );
    let stdout = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
      try {
        const result = JSON.parse(stdout);
        child.kill("SIGKILL");
        resolve(result.payloads.map((p: { text: string }) => p.text).join("\n"));
      } catch {}
    });
    child.on("error", reject);
    child.on("exit", (code) => reject(new Error(`openclaw exited with ${code}`)));
  });
}

async function main() {
  if (STEEL_API_KEY === "your-steel-api-key-here") {
    console.error("Set STEEL_API_KEY in .env (https://app.steel.dev/settings/api-keys)");
    process.exit(1);
  }
  if (ANTHROPIC_API_KEY === "your-anthropic-api-key-here") {
    console.error("Set ANTHROPIC_API_KEY in .env (https://console.anthropic.com/)");
    process.exit(1);
  }

  const client = new Steel({ steelAPIKey: STEEL_API_KEY });
  const session = await client.sessions.create();
  console.log(`Session: ${session.sessionViewerUrl}`);

  const stateDir = mkdtempSync(path.join(tmpdir(), "openclaw-steel-"));
  const configPath = path.join(stateDir, "openclaw.json");

  writeFileSync(
    configPath,
    JSON.stringify(
      {
        agents: { defaults: { model: { primary: "anthropic/claude-sonnet-5-5" } } },
        browser: {
          enabled: true,
          defaultProfile: "steel",
          profiles: {
            steel: {
              cdpUrl: `${session.websocketUrl}&apiKey=${STEEL_API_KEY}`,
            },
          },
        },
      },
      null,
      2,
    ),
  );

  try {
    const reply = await runOpenClaw({
      ...process.env,
      ANTHROPIC_API_KEY,
      OPENCLAW_STATE_DIR: stateDir,
      OPENCLAW_CONFIG_PATH: configPath,
    });
    console.log(`\n${reply}`);
  } finally {
    rmSync(stateDir, { recursive: true, force: true });
    await client.sessions.release(session.id);
    console.log("Session released");
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
