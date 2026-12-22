import { expect, test } from "@playwright/test";
import { PAGES } from "./pages.js";

for (const path of PAGES) {
  test(`${path} requests nothing from another host`, async ({ page }) => {
    const attempted = [];
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.hostname === "localhost" || url.protocol === "data:") return route.continue();
      attempted.push(url.href);
      return route.abort();
    });
    await page.goto(path, { waitUntil: "networkidle" });
    expect(attempted).toEqual([]);
  });
}
