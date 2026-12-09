/*
 * Run a short browser task on Steel, then read back the semantic agent trace of what happened.
 * https://github.com/steel-dev/steel-cookbook/tree/main/examples/agent-traces-ts
 */

import Steel from "steel-sdk";
import dotenv from "dotenv";

dotenv.config();

const STEEL_API_KEY = process.env.STEEL_API_KEY || "your-steel-api-key-here";

const client = new Steel({
  steelAPIKey: STEEL_API_KEY,
});

type TraceEvent = {
  type?: string;
  timestamp?: string;
  target?: { role?: string; accessibleName?: string; tagName?: string };
  navigation?: { url?: string };
  [key: string]: unknown;
};

function describe(event: TraceEvent): string {
  const time = event.timestamp?.slice(11, 23) ?? "";
  const kind = String(event.type ?? "event").padEnd(9);
  if (event.navigation?.url) return `${time} ${kind} ${event.navigation.url}`;
  const target = event.target;
  const what = target
    ? `${target.role ?? target.tagName} "${target.accessibleName ?? ""}"`
    : JSON.stringify(event).slice(0, 120);
  return `${time} ${kind} ${what}`;
}

async function fetchTrace(sessionId: string): Promise<TraceEvent[]> {
  const events: TraceEvent[] = [];
  let offset = 0;
  while (true) {
    const page = await client.sessions.agentTraces(sessionId, {
      limit: 100,
      offset,
    });
    events.push(...page.events);
    if (!page.hasMore || page.events.length === 0) break;
    offset += page.events.length;
  }
  return events;
}

async function main() {
  console.log("Steel Agent Traces (TypeScript)");
  console.log("=".repeat(60));

  if (STEEL_API_KEY === "your-steel-api-key-here") {
    console.warn("WARNING: Set STEEL_API_KEY in .env before running.");
    console.warn(
      "   Get your API key at: https://app.steel.dev/settings/api-keys"
    );
    throw new Error("Set STEEL_API_KEY");
  }

  const session = await client.sessions.create();
  console.log(`Session: ${session.sessionViewerUrl}`);

  try {
    const run = await client.sessions.commands(session.id, {
      commands: [
        { command: "tab", action: "new", url: "https://httpbin.org/forms/post" },
        {
          command: "fill",
          target: { label: "Customer name" },
          value: "Ada Lovelace",
        },
        { command: "click", target: { label: "Large" } },
        { command: "click", target: { label: "Bacon" } },
        { command: "click", target: { role: "button", name: "Submit order" } },
        { command: "wait", load: "load" },
      ],
    });
    console.log(`\nTask ${run.state}: ${run.ran} commands ran`);
    await new Promise((r) => setTimeout(r, 3000));
  } finally {
    await client.sessions.release(session.id);
    console.log("Session released");
  }

  let events: TraceEvent[] = [];
  for (let attempt = 0; attempt < 10 && events.length === 0; attempt++) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, 3000));
    events = await fetchTrace(session.id);
  }

  console.log(`\n--- Agent trace: ${events.length} events ---`);
  for (const event of events) {
    console.log(describe(event));
  }
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error("An error occurred:", error);
    process.exit(1);
  });
