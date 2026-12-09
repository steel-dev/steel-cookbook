/*
 * Solve a text-in-image captcha on a Steel session by pointing captchas.solveImage() at two XPaths.
 * https://github.com/steel-dev/steel-cookbook/tree/main/examples/captcha-image-ts
 */

import { chromium } from "playwright";
import Steel from "steel-sdk";
import dotenv from "dotenv";

dotenv.config();

const STEEL_API_KEY = process.env.STEEL_API_KEY || "your-steel-api-key-here";
const CAPTCHA_URL = process.env.CAPTCHA_URL || "https://2captcha.com/demo/normal";
const IMAGE_XPATH =
  process.env.IMAGE_XPATH ||
  "//img[contains(translate(@alt, 'CAPTCHA', 'captcha'), 'captcha')]";
const INPUT_XPATH = process.env.INPUT_XPATH || "//form//input[@type='text']";

const client = new Steel({ steelAPIKey: STEEL_API_KEY });

async function main() {
  console.log("Steel image captcha (TypeScript)");
  console.log("=".repeat(60));

  if (STEEL_API_KEY === "your-steel-api-key-here") {
    console.warn("WARNING: Set STEEL_API_KEY in .env before running.");
    console.warn("   Get your API key at: https://app.steel.dev/settings/api-keys");
    throw new Error("Set STEEL_API_KEY");
  }

  const session = await client.sessions.create({
    solveCaptcha: true,
    stealthConfig: { autoCaptchaSolving: false },
  });
  console.log(`Session ${session.id}`);
  console.log(`Live view: ${session.sessionViewerUrl}`);

  const browser = await chromium.connectOverCDP(
    `${session.websocketUrl}&apiKey=${STEEL_API_KEY}`
  );

  try {
    const page = browser.contexts()[0].pages()[0];
    await page.goto(CAPTCHA_URL);
    await page.locator(`xpath=${IMAGE_XPATH}`).waitFor();
    await page.locator(`xpath=${INPUT_XPATH}`).waitFor();
    console.log("Captcha image is on the page");

    const result = await client.sessions.captchas.solveImage(session.id, {
      imageXPath: IMAGE_XPATH,
      inputXPath: INPUT_XPATH,
      url: page.url(),
    });
    console.log(`solveImage: success=${result.success} ${result.message ?? ""}`);

    const typed = await page.locator(`xpath=${INPUT_XPATH}`).inputValue();
    console.log(`Input now holds: "${typed}"`);

    await page.locator("form button[type='submit']").first().click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: "result.png" });
    console.log("Saved result.png after submitting");
  } finally {
    await browser.close();
    await client.sessions.release(session.id);
    console.log("Session released");
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("An error occurred:", error);
    process.exit(1);
  });
