import { preview } from "vite";
import sharp from "sharp";
process.env.PLAYWRIGHT_BROWSERS_PATH = process.cwd() + "/browsers";
const { chromium } = await import("@playwright/test");
const server = await preview({ preview: { host: "127.0.0.1", port: 5187 } });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
p.on("pageerror", console.log);
await p.addInitScript(() => {
  window.stats = { fps: 0, cls: 0, lcp: 0, long: 0 };
  for (const type of ["largest-contentful-paint", "layout-shift", "longtask"])
    new PerformanceObserver((list) => {
      for (const r of list.getEntries()) {
        if (type === "layout-shift" && !r.hadRecentInput) stats.cls += r.value;
        if (type === "largest-contentful-paint") stats.lcp = r.startTime;
        if (type === "longtask") stats.long += r.duration;
      }
    }).observe({ type, buffered: true });
  let n = 0;
  function frame(t) {
    if (t < 5500) {
      n++;
      requestAnimationFrame(frame);
    } else stats.fps = (n * 1000) / t;
  }
  requestAnimationFrame(frame);
});
await p.goto("http://127.0.0.1:5187/");
await p.waitForTimeout(6100);
console.log(
  await p.evaluate(() => ({
    ...stats,
    load: performance.getEntriesByType("navigation")[0].loadEventEnd,
    bytes: performance
      .getEntriesByType("resource")
      .reduce((a, x) => a + x.transferSize, 0),
  })),
);
await p.screenshot({ path: "art/home.png" });
await p.emulateMedia({ reducedMotion: "reduce" });
for (const id of ["dress", "artists", "gallery", "about"]) {
  await p.locator("#" + id).scrollIntoViewIfNeeded();
  await p.waitForTimeout(500);
}
await p.screenshot({ path: "art/all.png", fullPage: true });
await b.close();
await server.close();
for (const n of ["home", "all", "390"])
  await sharp("art/" + n + ".png")
    .resize(n == "home" ? 760 : 300)
    .png()
    .toFile("art/" + n + "thumb.png");
