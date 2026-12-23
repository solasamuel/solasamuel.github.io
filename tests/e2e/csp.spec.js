import { expect, test } from "@playwright/test";
import { PAGES } from "./pages.js";

// The policy must block nothing the site itself uses, and the theme script
// must still run under it.
for (const path of PAGES) {
  test(`${path} breaks no rule of its security policy`, async ({ page }) => {
    await page.addInitScript(() => {
      window.__violations = [];
      document.addEventListener("securitypolicyviolation", (e) =>
        window.__violations.push(`${e.violatedDirective} ${e.blockedURI}`),
      );
    });
    await page.goto(path, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => window.__violations)).toEqual([]);
    await expect(page.locator("html")).toHaveClass(/\bjs\b/);
  });
}

test("the policy blocks an inline script it does not name", async ({ page }) => {
  await page.goto("/");
  const ran = await page.evaluate(
    () =>
      new Promise((resolve) => {
        window.__ran = false;
        document.addEventListener("securitypolicyviolation", () => resolve(window.__ran), { once: true });
        const s = document.createElement("script");
        s.textContent = "window.__ran = true";
        document.body.append(s);
        setTimeout(() => resolve(window.__ran), 1000);
      }),
  );
  expect(ran).toBe(false);
});
