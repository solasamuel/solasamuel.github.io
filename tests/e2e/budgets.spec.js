import { expect, test } from "@playwright/test";
import { PAGES, WIDTHS } from "./pages.js";

for (const path of PAGES) {
  for (const width of WIDTHS) {
    test(`${path} does not shift layout while loading at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript(() => {
        window.__cls = 0;
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
        }).observe({ type: "layout-shift", buffered: true });
      });
      await page.goto(path, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      expect(await page.evaluate(() => window.__cls)).toBe(0);
    });
  }

  test(`${path} loads at most four font files`, async ({ page }) => {
    const fonts = [];
    page.on("request", (r) => r.resourceType() === "font" && fonts.push(r.url()));
    await page.goto(path, { waitUntil: "networkidle" });
    expect(fonts.length).toBeLessThanOrEqual(4);
  });
}

// The spec's limit is for a text post; every page is held to it.
for (const path of PAGES) {
  test(`${path} weighs under 200 KB, images excluded`, async ({ page }) => {
    await page.goto(path, { waitUntil: "networkidle" });
    const bytes = await page.evaluate(() =>
      performance
        .getEntriesByType("navigation")
        .concat(performance.getEntriesByType("resource"))
        .filter((e) => e.initiatorType !== "img")
        .reduce((sum, e) => sum + (e.transferSize || e.encodedBodySize), 0),
    );
    expect(bytes).toBeGreaterThan(0);
    expect(bytes).toBeLessThan(200 * 1024);
  });
}
