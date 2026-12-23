import AxeBuilder from "@axe-core/playwright";
import { expect as baseExpect, test } from "@playwright/test";

// The first search downloads and compiles Pagefind's WebAssembly, which can
// take several seconds on a slow machine (or an emulated one), so checks here
// wait up to 15 s instead of the usual 5.
const expect = baseExpect.configure({ timeout: 15_000 });
import { WRITING } from "./pages.js";

// Search on the Writing pages of the development build, which has the draft
// post to find.
const TITLE = "A 2016 integrated GPU reads prompts six times faster than its CPU";
const POST = "/writing/integrated-gpu-prompt-speed/";

/** Watches for security policy violations and requests to other hosts. */
async function watch(page) {
  const offsite = [];
  page.on("request", (r) => {
    const url = new URL(r.url());
    if (url.hostname !== "localhost" && url.protocol !== "data:") offsite.push(url.href);
  });
  await page.addInitScript(() => {
    window.__violations = [];
    document.addEventListener("securitypolicyviolation", (e) =>
      window.__violations.push(`${e.violatedDirective} ${e.blockedURI}`),
    );
  });
  return { offsite, violations: () => page.evaluate(() => window.__violations) };
}

const field = (page) => page.getByRole("searchbox", { name: "Search writing" });
const results = (page) => page.locator("[data-search-results]");
const status = (page) => page.getByRole("status");

test("finds a post by a word in its text, and marks the word in the excerpt", async ({ page }) => {
  const seen = await watch(page);
  await page.goto("/writing/");
  await field(page).fill("Vulkan");
  await expect(status(page)).toHaveText("1 piece matches “Vulkan”");
  await expect(page.locator("[data-search-list]")).toBeHidden();
  const item = results(page).locator(".post-item");
  await expect(item).toHaveCount(1);
  await expect(item.getByRole("link", { name: TITLE })).toHaveAttribute("href", POST);
  await expect(item.locator("time")).toHaveText("9 Jan 2027");
  await expect(item.locator("time")).toHaveAttribute("datetime", "2027-01-09");
  await expect(item.locator(".chip")).toHaveText("benchmark");
  await expect(item.locator(".post-item__pillar")).toHaveText("Private AI");
  await expect(item.locator(".post-item__summary mark").first()).toHaveText(/vulkan/i);
  expect(seen.offsite).toEqual([]);
  expect(await seen.violations()).toEqual([]);
});

test("says so when nothing matches", async ({ page }) => {
  await page.goto("/writing/");
  await field(page).fill("zzqxj");
  await expect(status(page)).toHaveText("No pieces match “zzqxj”");
  await expect(results(page).locator(".post-item")).toHaveCount(0);
});

test("brings the list back when the field is cleared", async ({ page }) => {
  await page.goto("/writing/");
  await field(page).fill("Vulkan");
  await expect(results(page)).toBeVisible();
  await field(page).fill("");
  await expect(results(page)).toBeHidden();
  await expect(page.locator("[data-search-list]")).toBeVisible();
  await expect(status(page)).toHaveText("");
});

test("does nothing when the form is submitted, so the page is not reloaded", async ({ page }) => {
  await page.goto("/writing/");
  await field(page).fill("Vulkan");
  await field(page).press("Enter");
  await expect(status(page)).toHaveText("1 piece matches “Vulkan”");
  expect(new URL(page.url()).pathname).toBe("/writing/");
  expect(new URL(page.url()).search).toBe("");
});

test("on a pillar page, searches that pillar only", async ({ page }) => {
  await page.goto("/writing/private-ai/");
  await field(page).fill("Vulkan");
  await expect(status(page)).toHaveText("1 piece matches “Vulkan” in Private AI");
  await page.goto("/writing/security/");
  await field(page).fill("Vulkan");
  await expect(status(page)).toHaveText("No pieces match “Vulkan” in Agent security");
});

test("shows the excerpt as text, never as markup from the page", async ({ page }) => {
  await page.goto("/writing/");
  await field(page).fill("llama.cpp");
  await expect(results(page).locator(".post-item")).toHaveCount(1);
  const tags = await results(page).locator(".post-item__summary *").evaluateAll((els) => els.map((e) => e.tagName));
  expect(tags.every((t) => t === "MARK")).toBe(true);
});

test("loads the search index only once someone searches", async ({ page }) => {
  const loaded = [];
  page.on("request", (r) => r.url().includes("/pagefind/") && loaded.push(r.url()));
  await page.goto("/writing/", { waitUntil: "networkidle" });
  expect(loaded).toEqual([]);
  await field(page).fill("Vulkan");
  await expect(status(page)).toHaveText(/matches/);
  expect(loaded.length).toBeGreaterThan(0);
});

test("results pass axe, in both themes", async ({ page }) => {
  for (const scheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/writing/");
    await field(page).fill("Vulkan");
    await expect(results(page).locator(".post-item")).toHaveCount(1);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag2aaa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
      .analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
  }
});

for (const path of WRITING) {
  test(`${path} search field is at least 44px high and reachable by keyboard`, async ({ page }) => {
    await page.goto(path);
    const box = await field(page).boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
    await field(page).focus();
    await expect(field(page)).toBeFocused();
  });
}

test.describe("with scripts disabled", () => {
  test.use({ javaScriptEnabled: false });
  for (const path of WRITING) {
    test(`${path} hides the search field and keeps the list`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('form[role="search"]')).toBeHidden();
      await expect(page.locator("[data-search-list]")).toBeVisible();
    });
  }
});
