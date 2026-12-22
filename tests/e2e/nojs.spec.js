import { expect, test } from "@playwright/test";
import { PAGES } from "./pages.js";

test.use({ javaScriptEnabled: false });

for (const path of PAGES) {
  test(`${path} works with scripts disabled`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible();
    expect((await page.locator("main").innerText()).length).toBeGreaterThan(20);
    await expect(page.locator('nav[aria-label="Main"] a')).toHaveCount(6);
    for (const link of await page.locator('nav[aria-label="Main"] a').all()) {
      await expect(link).toBeVisible();
    }
    await expect(page.locator("footer")).toBeVisible();
    await expect(page.locator("[data-theme-toggle]")).toBeHidden();
  });
}
