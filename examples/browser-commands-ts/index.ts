/*
 * Fill and submit a form with Steel's high-level browser commands. No Playwright, no CDP.
 * https://github.com/steel-dev/steel-cookbook/tree/main/examples/browser-commands-ts
 */

import Steel from "steel-sdk";
import dotenv from "dotenv";

dotenv.config();

const STEEL_API_KEY = process.env.STEEL_API_KEY || "your-steel-api-key-here";

const client = new Steel({
  steelAPIKey: STEEL_API_KEY,
});

async function main() {
  console.log("Steel Browser Commands (TypeScript)");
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
    const opened = await client.sessions.commands(session.id, {
      commands: [
        { command: "tab", action: "new", url: "https://httpbin.org/forms/post" },
        { command: "snapshot", interactive: true },
      ],
    });

    const snapshot = opened.results.find((r) => r.command === "snapshot");
    if (snapshot?.command === "snapshot") {
      console.log("\n--- Interactive snapshot ---");
      console.log(snapshot.snapshot);
    }

    const submitted = await client.sessions.commands(session.id, {
      commands: [
        {
          command: "fill",
          target: { label: "Customer name" },
          value: "Ada Lovelace",
        },
        {
          command: "fill",
          target: { label: "Telephone" },
          value: "555-0100",
        },
        { command: "click", target: { label: "Medium" } },
        { command: "click", target: { role: "button", name: "Submit order" } },
        { command: "wait", load: "load" },
        { command: "get", what: "text", target: "body" },
      ],
    });

    console.log(`\nState: ${submitted.state}, ran ${submitted.ran} commands`);
    for (const result of submitted.results) {
      const status = result.ok ? "ok" : `failed (${result.error?.code})`;
      console.log(`  ${result.command.padEnd(8)} ${status}`);
    }

    const body = submitted.results.find((r) => r.command === "get");
    if (body?.command === "get" && body.ok) {
      console.log("\n--- httpbin echoed back ---");
      console.log(JSON.parse(String(body.value)).form);
    }
  } finally {
    await client.sessions.release(session.id);
    console.log("\nSession released");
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
