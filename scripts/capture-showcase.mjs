import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const base = new URL(process.env.SHOWCASE_URL || "http://localhost:3000");
if (!["localhost", "127.0.0.1", "[::1]"].includes(base.hostname)) {
  throw new Error("Showcase captures require a local application URL.");
}

await mkdir("docs/screenshots", { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 2,
    colorScheme: "dark",
  });
  const page = await context.newPage();
  await page.goto(base.origin, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Care overview" }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: "docs/screenshots/overview.png",
    animations: "disabled",
  });
  await page.screenshot({
    path: "docs/screenshots/dashboard.png",
    fullPage: true,
    animations: "disabled",
  });

  const navigation = page.getByRole("navigation");
  await navigation.getByRole("button", { name: "Get help now" }).click();
  await page.getByRole("button", { name: "No immediate concern" }).click();
  await page.getByRole("heading", { name: "What is happening?" }).waitFor();
  await page.screenshot({
    path: "docs/screenshots/guided-support.png",
    animations: "disabled",
  });

  await navigation.getByRole("button", { name: "Care playbook" }).click();
  await page.getByRole("heading", { name: "Family preferences" }).waitFor();
  await page.screenshot({
    path: "docs/screenshots/care-playbook.png",
    animations: "disabled",
  });

  await navigation.getByRole("button", { name: "Insights" }).click();
  await page.getByRole("heading", { name: "Recorded observations" }).waitFor();
  await page.waitForFunction(() => {
    const bar = document.querySelector(".recharts-bar-rectangle path");
    return bar && bar.getBoundingClientRect().width > 10;
  });
  await page.waitForTimeout(1800);
  await page.screenshot({
    path: "docs/screenshots/insights.png",
    animations: "disabled",
  });
  await context.close();
} finally {
  await browser.close();
}
