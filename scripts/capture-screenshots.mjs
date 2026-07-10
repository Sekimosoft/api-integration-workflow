/**
 * Capture portfolio README screenshots from the live demo (or local dev).
 *
 * Requires: npm install -D playwright && npx playwright install chromium
 *
 * Usage:
 *   node scripts/capture-screenshots.mjs
 *
 * Optional env:
 *   SCREENSHOT_BASE=https://api-integration-workflow-web.onrender.com
 */
import { chromium } from "playwright";
import { mkdir } from "fs/promises";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const BASE =
  process.env.SCREENSHOT_BASE ?? "https://api-integration-workflow-web.onrender.com";

async function hydrate(page) {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    await page.goto(BASE, { waitUntil: "load", timeout: 180000 });
    await page.waitForTimeout(20000);
    const count = await page.locator("input").count();
    if (count > 0) return;
    console.warn(`Hydrate attempt ${attempt}: form not ready (${count} inputs), retrying…`);
  }
  throw new Error("Page did not render form inputs after retries");
}

async function setIdempotencyKey(page, key) {
  const field = page.locator("input").first();
  await field.waitFor({ state: "visible", timeout: 60000 });
  await field.click();
  await field.fill(key);
}

async function runWorkflow(page, locale) {
  await hydrate(page);

  if (locale === "ja") {
    await page.getByRole("button", { name: "Switch language to Japanese" }).click();
    await page.waitForTimeout(600);
  }

  const loadSample =
    locale === "ja" ? "サンプルを読み込む" : "Load sample";
  const execute =
    locale === "ja" ? "ワークフローを実行" : "Execute workflow";
  const resultHeading =
    locale === "ja" ? "ワークフロー実行" : "Workflow execution";

  await page.getByRole("button", { name: loadSample }).click();
  await page.waitForTimeout(800);

  const uniqueKey = `screenshot-${locale}-${Date.now()}`;
  await setIdempotencyKey(page, uniqueKey);

  await page.getByRole("button", { name: execute }).click();
  await page.getByRole("heading", { name: resultHeading }).waitFor({ timeout: 120000 });
  await page.waitForTimeout(800);
}

async function captureSuccess(page, locale, filename) {
  await runWorkflow(page, locale);
  await page.screenshot({
    path: join(ROOT, "docs/screenshots", filename),
    fullPage: true,
  });
}

async function captureDuplicate(page) {
  await hydrate(page);

  const stamp = Date.now();
  const uniqueKey = `screenshot-dup-${stamp}`;
  const uniqueEmail = `alex.morgan.${stamp}@northwind-demo.local`;

  await page.getByRole("button", { name: "Load sample" }).click();
  await page.waitForTimeout(800);

  const inputs = page.locator("input");
  await inputs.nth(0).fill(uniqueKey);
  await inputs.nth(2).fill(uniqueEmail);

  await page.getByRole("button", { name: "Execute workflow" }).click();
  await page.getByRole("heading", { name: "Workflow execution" }).waitFor({ timeout: 120000 });
  await page.waitForTimeout(400);

  await page.getByRole("button", { name: "Execute workflow" }).click();
  await page.getByText("Duplicate request (cached result)").waitFor({ timeout: 120000 });
  await page.waitForTimeout(800);

  await page.screenshot({
    path: join(ROOT, "docs/screenshots/screenshot-en-duplicate.png"),
    fullPage: true,
  });
}

await mkdir(join(ROOT, "docs/screenshots"), { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

await captureSuccess(page, "en", "screenshot-en.png");
await captureSuccess(page, "ja", "screenshot-ja.png");

const dupPage = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await captureDuplicate(dupPage);

await browser.close();
console.log("Screenshots saved to docs/screenshots/");
