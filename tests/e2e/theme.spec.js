import { expect, test } from "@playwright/test";
import { THEMES, useTheme } from "./pages.js";

const button = (page) => page.locator("[data-theme-toggle]");

for (const theme of THEMES) {
  test(`applies ${theme.name} before the first paint and labels the button`, async ({ page }) => {
    await useTheme(page, theme);
    // Record the theme attribute at the moment <body> is inserted: a stored
    // choice must already be on <html> before any content exists. The
    // stylesheet in <head> blocks painting until it loads, so nothing can be
    // drawn in the wrong theme.
    await page.addInitScript(() => {
      new MutationObserver((records, observer) => {
        if (document.body) {
          window.__themeAtBody = document.documentElement.dataset.theme ?? null;
          observer.disconnect();
        }
      }).observe(document, { childList: true, subtree: true });
    });
    await page.goto("/");
    expect(await page.evaluate(() => window.__themeAtBody)).toBe(theme.stored);
    await expect(page.locator("body")).toHaveCSS("background-color", theme.bg);
    const effective = theme.stored ?? theme.scheme;
    await expect(button(page)).toHaveText(`theme: ${effective}`);
    await expect(button(page)).toBeVisible();
  });
}

test("the button switches theme and the choice survives a reload", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await button(page).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(14, 21, 25)");
  await expect(button(page)).toHaveText("theme: dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await button(page).click();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(246, 248, 249)");
});

test("the button can be used from the keyboard", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await button(page).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});
