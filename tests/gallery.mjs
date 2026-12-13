import { createServer } from "vite";
import assert from "node:assert/strict";
process.env.PLAYWRIGHT_BROWSERS_PATH = process.cwd() + "/browsers";
const { chromium } = await import("@playwright/test");
const app = await createServer({
  server: { host: "127.0.0.1", port: 5188, strictPort: true },
});
await app.listen();
const b = await chromium.launch();
try {
  const page = await b.newPage({
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  page.setDefaultTimeout(60000);
  await page.route("**/src/gallery.ts*", (r) =>
    r.fulfill({
      contentType: "application/javascript",
      body: 'export const gallery=[{file:"one",caption:"Test A"},{file:"two",caption:"Test B"}]',
    }),
  );
  await page.route("**/images/gallery/*", (r) =>
    r.fulfill({ path: "public/branding/logo.png" }),
  );
  await page.goto("http://127.0.0.1:5188/");
  page.on("pageerror", console.log);
  const tile = page.locator(".masonry button").first();
  await tile.scrollIntoViewIfNeeded();
  await page
    .locator(".masonry img")
    .first()
    .evaluate((img) => img.decode());

  await tile.tap();

  await page.screenshot({ path: "art/gallery-test.png" });

  page.setDefaultTimeout(5000);
  await page.locator("dialog[open]").waitFor();
  await page.keyboard.press("ArrowRight");

  await page.getByText("Test B · 2 / 2").waitFor();
  await page.getByText("Previous", { exact: true }).click();
  await page.getByText("Test A · 1 / 2").waitFor();
  await page.keyboard.press("Escape");
  await page.locator("dialog").waitFor({ state: "detached" });
  assert.equal(await page.locator("dialog").count(), 0);
  console.log("Mock gallery passed");
} finally {
  await b.close();
  await app.close();
}
