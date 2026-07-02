// End-to-end drive of the form-filler app in headless system Chrome.
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright-core");

const BASE = process.env.BASE_URL || "http://localhost:5199";
const OUTPUT = path.join(__dirname, "output");
const SHOTS = path.join(OUTPUT, "shots");
fs.mkdirSync(SHOTS, { recursive: true });

function apiKey() {
  const env = fs.readFileSync(path.join(__dirname, "..", "hidden", "apikeys.env"), "utf8");
  const match = env.match(/^CLAUDE=(.+)$/m);
  if (!match) throw new Error("CLAUDE key not found in hidden/apikeys.env");
  return match[1].trim();
}

async function shot(page, name) {
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true });
  console.log(`[shot] ${name}`);
}

async function answerCurrent(page) {
  if (await page.locator(".address-field").count()) {
    const fields = {
      "Street address": "123 Maple Avenue",
      "Unit / Apt (if applicable)": "Apt 4B",
      "City / Town": "Springfield",
      "State / Province": "IL",
      "Postal code": "62704",
      "Country": "USA",
    };
    for (const [label, value] of Object.entries(fields)) {
      await page.getByLabel(label).fill(value);
    }
    return "address";
  }
  if (await page.locator("input[type=date]").count()) {
    await page.locator("input[type=date]").fill("1990-04-12");
    return "date";
  }
  if (await page.locator(".options-field").count()) {
    await page.locator(".options-field .option").first().click();
    return "options";
  }
  if (await page.locator(".toggle-field input[type=checkbox]").count()) {
    await page.locator(".toggle-field input[type=checkbox]").check();
    return "toggle";
  }
  if (await page.locator(".dollar-field input").count()) {
    await page.locator(".dollar-field input").fill("55000");
    return "dollar";
  }
  if (await page.locator("input[type=number]").count()) {
    await page.locator("input[type=number]").fill("42");
    return "number";
  }
  if (await page.locator("textarea").count()) {
    await page.locator("textarea").fill("No additional comments. Thank you.");
    return "textarea";
  }
  if (await page.locator(".field input[type=text]").count()) {
    await page.locator(".field input[type=text]").first().fill("Samuel T. Tobia");
    return "text";
  }
  return "none";
}

async function main() {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => consoleErrors.push(`pageerror: ${err.message}`));

  // 1. Settings: enter the API key through the real UI
  await page.goto(`${BASE}/#/settings`);
  await page.getByLabel("Anthropic API key").fill(apiKey());
  await shot(page, "01-settings");

  // 2. Home: upload the test PDF
  await page.goto(`${BASE}/#/`);
  await page.waitForSelector("text=Recent forms");
  await page.locator('input[accept="application/pdf"]').setInputFiles(
    path.join(OUTPUT, "test-form.pdf"),
  );
  await page.waitForURL(/#\/form/, { timeout: 30000 });
  await shot(page, "02-extracting");

  // 3. Wait for the vision extraction to finish (Opus + image can take minutes)
  const done = page.getByText("Page 1: done");
  const errorChip = page.locator("p.error");
  const start = Date.now();
  await Promise.race([
    done.waitFor({ timeout: 300000 }),
    errorChip.waitFor({ timeout: 300000 }).then(async () => {
      throw new Error(`extraction error: ${await errorChip.innerText()}`);
    }),
  ]);
  console.log(`[extract] finished in ${((Date.now() - start) / 1000).toFixed(1)}s`);
  const summary = await page.locator(".hint").last().innerText();
  console.log(`[extract] ${summary}`);
  await shot(page, "03-extracted");

  // 4. Answer every question through the one-at-a-time flow
  await page.getByRole("button", { name: /Continue form/ }).click();
  await page.waitForURL(/#\/input-form/);
  for (let step = 0; step < 20; step++) {
    await page.waitForSelector(".input-description");
    const question = await page.locator("h1").innerText();
    const description = (await page.locator(".input-description").innerText()).slice(0, 90);
    const kind = await answerCurrent(page);
    console.log(`[answer] ${question.replace(/\s+/g, " ")} -> ${kind} :: ${description}`);
    if (step === 0 || step === 2) await shot(page, `04-question-${step + 1}`);
    await page.locator("button.primary").click();
    await page.waitForTimeout(300);
    if (!page.url().includes("input-form")) break;
  }

  // 5. Review overlay view
  await page.waitForURL(/#\/pdf-view/, { timeout: 15000 });
  await page.waitForSelector(".pdf-page-canvas img", { timeout: 30000 });
  await page.waitForTimeout(1000);
  await shot(page, "05-review");

  // 6. Publish and save the filled PDF
  await page.goto(`${BASE}/#/form`);
  const downloadPromise = page.waitForEvent("download", { timeout: 60000 });
  await page.getByRole("button", { name: /Publish PDF/ }).click();
  const download = await downloadPromise;
  const outPath = path.join(OUTPUT, "filled.pdf");
  await download.saveAs(outPath);
  console.log(`[publish] saved ${outPath} (${fs.statSync(outPath).size} bytes)`);
  await shot(page, "06-menu-after-publish");

  if (consoleErrors.length) {
    console.log("[console errors]");
    for (const error of consoleErrors) console.log("  -", error.slice(0, 300));
  } else {
    console.log("[console errors] none");
  }

  await browser.close();
}

main().catch((err) => { console.error(err); process.exit(1); });
