/*
 * Tag Steel sessions with a customer id, fetch the exact cost after release, and total it per customer.
 * https://github.com/steel-dev/steel-cookbook/tree/main/examples/session-cost-ts
 */

import Steel from "steel-sdk";
import dotenv from "dotenv";

dotenv.config();

const STEEL_API_KEY = process.env.STEEL_API_KEY || "your-steel-api-key-here";
const CUSTOMER_ID = process.env.CUSTOMER_ID || "cus_demo_001";
const RELEASE = process.env.RELEASE || "2026.12.09";

const client = new Steel({ steelAPIKey: STEEL_API_KEY });

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchCost(sessionId: string) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await client.sessions.cost(sessionId);
    } catch (error) {
      const notFinalized = error instanceof Steel.APIError && error.status === 409;
      if (!notFinalized || attempt >= 5) throw error;
      await sleep(2000);
    }
  }
}

async function runJob() {
  const session = await client.sessions.create({
    metadata: { customer_id: CUSTOMER_ID },
  });
  console.log(`Session ${session.id} created for ${CUSTOMER_ID}`);

  try {
    await sleep(5000);
    const { metadata } = await client.sessions.updateMetadata(session.id, {
      metadata: { release: RELEASE, status: "done" },
    });
    console.log("Metadata now:", metadata);
  } finally {
    await client.sessions.release(session.id);
    console.log("Session released");
  }

  const cost = await fetchCost(session.id);
  console.log(
    `Cost: $${cost.totalCost.toFixed(6)} ` +
      `(browser ${cost.usage.browser.value} ${cost.usage.browser.unit}, ` +
      `captcha solves ${cost.usage.captcha.solves}, proxy ${cost.usage.proxy.bytes} bytes)`
  );
}

async function customerTotal(customerId: string) {
  let total = 0;
  let count = 0;
  for await (const s of client.sessions.list({
    metadata: { customer_id: customerId },
    status: "released",
  })) {
    try {
      const cost = await client.sessions.cost(s.id);
      total += cost.totalCost;
      count++;
    } catch {
      console.warn(`  skipped ${s.id}: cost not ready`);
    }
  }
  return { total, count };
}

async function main() {
  console.log("Steel session cost (TypeScript)");
  console.log("=".repeat(60));

  if (STEEL_API_KEY === "your-steel-api-key-here") {
    console.warn("WARNING: Set STEEL_API_KEY in .env before running.");
    console.warn("   Get your API key at: https://app.steel.dev/settings/api-keys");
    throw new Error("Set STEEL_API_KEY");
  }

  await runJob();

  console.log(`\nTotalling released sessions for ${CUSTOMER_ID}...`);
  const { total, count } = await customerTotal(CUSTOMER_ID);
  console.log(`${CUSTOMER_ID}: ${count} sessions, $${total.toFixed(6)}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("An error occurred:", error);
    process.exit(1);
  });
