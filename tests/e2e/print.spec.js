import { expect, test } from "@playwright/test";
import { POSTS, THEMES, useTheme } from "./pages.js";

// A4 at 96 px to the inch, less the browser's default print margins.
const A4 = { width: 718, height: 1047 };

const HIDDEN = [".skip-link", ".site-nav", "[data-theme-toggle]", ".rail__toc", ".site-footer__links", ".more-writing"];
const KEPT = [".wordmark", "h1", ".lead", ".post__byline", ".scope", ".prose", ".data-table", ".chart",
  ".limitations", ".references", ".corrections", ".site-footer__byline"];
// Boxes that are read as one piece, so a page break must not cut them.
const WHOLE = [".scope", ".limitations", ".chart-frame", ".data-table", ".code-block", ".cite", ".corrections"];

for (const path of POSTS) {
  for (const theme of THEMES) {
    test(`${path} prints dark text on white, theme ${theme.name}`, async ({ page }) => {
      await useTheme(page, theme);
      await page.emulateMedia({ media: "print", colorScheme: theme.scheme });
      await page.goto(path);
      const colours = await page.evaluate(() => {
        const cs = (s) => getComputedStyle(document.querySelector(s));
        return { bg: cs("body").backgroundColor, ink: cs("body").color, title: cs("h1").color };
      });
      expect(colours).toEqual({ bg: "rgb(255, 255, 255)", ink: "rgb(0, 0, 0)", title: "rgb(0, 0, 0)" });
    });
  }

  test.describe(`${path} in print`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize(A4);
      await page.emulateMedia({ media: "print" });
      await page.goto(path);
    });

    test("leaves out navigation and controls, and keeps the article", async ({ page }) => {
      for (const s of HIDDEN) {
        for (const el of await page.locator(s).all()) await expect(el, s).toBeHidden();
      }
      for (const s of KEPT) await expect(page.locator(s).first(), s).toBeVisible();
    });

    test("prints the address after each link that leaves the page", async ({ page }) => {
      const links = await page.$$eval(".prose a[href], .references a[href], .cite a[href], .corrections a[href]", (as) =>
        as.map((a) => ({
          href: a.getAttribute("href"),
          after: getComputedStyle(a, "::after").content,
        })),
      );
      expect(links.length).toBeGreaterThan(0);
      for (const { href, after } of links) {
        if (href.startsWith("#")) expect(after, href).toBe("none");
        else expect(after, href).toContain(href.startsWith("/") ? `solasamuel.github.io${href}` : href);
      }
    });

    test("keeps boxes, tables and charts whole across pages", async ({ page }) => {
      for (const s of WHOLE) {
        for (const el of await page.locator(s).all()) {
          expect(await el.evaluate((e) => getComputedStyle(e).breakInside), s).toBe("avoid");
        }
      }
      for (const h of await page.locator(".prose h2, .references h2").all()) {
        expect(await h.evaluate((e) => getComputedStyle(e).breakAfter)).toBe("avoid");
      }
    });

    test("fits the page width: code wraps and tables do not scroll", async ({ page }) => {
      const cut = await page.$$eval("main *", (els) =>
        els
          .filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== "visible")
          .map((e) => `${e.tagName.toLowerCase()}.${e.className} (${e.scrollWidth} > ${e.clientWidth})`),
      );
      expect(cut).toEqual([]);
      const { scroll, client } = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }));
      expect(scroll).toBeLessThanOrEqual(client);
      for (const pre of await page.locator("pre").all()) {
        expect(await pre.evaluate((e) => getComputedStyle(e).whiteSpace)).toBe("pre-wrap");
      }
    });

    test("keeps all text dark, as printers leave out background colours", async ({ page }) => {
      const light = await page.$$eval("body *", (els) =>
        els
          .filter((e) => e.checkVisibility() && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))
          .filter((e) => {
            const [r, g, b] = getComputedStyle(e).color.match(/\d+/g).map(Number);
            return 0.2126 * r + 0.7152 * g + 0.0722 * b > 140;
          })
          .map((e) => `${e.tagName.toLowerCase()}.${e.className}: ${e.textContent.trim().slice(0, 30)}`),
      );
      expect(light).toEqual([]);
    });

    test("makes a PDF", async ({ page }) => {
      const pdf = await page.pdf({ format: "A4" });
      expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    });
  });
}
