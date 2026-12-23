// Visual snapshots. Baselines are made on Linux (the Playwright container),
// so this file runs only in the "visual" project: in CI, or locally with
// npm run test:visual.
import { expect, test } from "@playwright/test";
import { WIDTHS, useTheme } from "./pages.js";

const SHOTS = [
  { path: "/", name: "home" },
  { path: "/writing/", name: "writing" },
  { path: "/writing/security/", name: "writing-empty" },
  { path: "/log/", name: "log" },
  { path: "/research/", name: "research" },
  { path: "/work/", name: "work" },
  { path: "/talks/", name: "talks" },
  { path: "/about/", name: "about" },
  { path: "/disclosure/", name: "disclosure" },
  { path: "/404.html", name: "404" },
  { path: "/writing/integrated-gpu-prompt-speed/", name: "post" },
];

for (const { path, name } of SHOTS) {
  for (const width of WIDTHS) {
    for (const scheme of ["light", "dark"]) {
      test(`${name} at ${width}px, ${scheme}`, async ({ page }) => {
        await useTheme(page, { scheme, stored: null });
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        await expect(page).toHaveScreenshot(`${name}-${width}-${scheme}.png`, {
          fullPage: true,
          // The build date changes every day.
          mask: [page.locator("[data-build-date]")],
        });
      });
    }
  }
}

// The post as printed on A4 (screen-sized, with print styles applied), from
// a dark system theme: it must still come out dark on white.
test("post in print, from a dark theme", async ({ page }) => {
  await useTheme(page, { scheme: "dark", stored: "dark" });
  await page.emulateMedia({ media: "print", colorScheme: "dark" });
  await page.setViewportSize({ width: 718, height: 1047 });
  await page.goto("/writing/integrated-gpu-prompt-speed/");
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot("post-print.png", {
    fullPage: true,
    mask: [page.locator("[data-build-date]")],
  });
});
