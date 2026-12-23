import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { PAGES, THEMES, WIDTHS, useTheme } from "./pages.js";

// axe has no WCAG 2.2 AAA rule set; this is every WCAG rule it has, up to
// 2.2 AA, plus AAA (enhanced contrast and others) and best practice.
const TAGS = ["wcag2a", "wcag2aa", "wcag2aaa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

const summarise = (violations) =>
  violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);

for (const path of PAGES) {
  for (const theme of THEMES) {
    test(`${path} passes axe, theme ${theme.name}`, async ({ page }) => {
      await useTheme(page, theme);
      await page.goto(path);
      await expect(page.locator("body")).toHaveCSS("background-color", theme.bg);
      const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(summarise(violations)).toEqual([]);
    });
  }

  test(`${path} has one h1 and no skipped heading levels`, async ({ page }) => {
    await page.goto(path);
    const levels = await page.$$eval("h1, h2, h3, h4, h5, h6", (hs) => hs.map((h) => Number(h.tagName[1])));
    expect(levels.filter((l) => l === 1)).toHaveLength(1);
    expect(levels[0]).toBe(1);
    levels.forEach((l, i) => i && expect(l, `heading ${i}`).toBeLessThanOrEqual(levels[i - 1] + 1));
  });

  test(`${path} shows a focus outline on everything it can focus`, async ({ page }) => {
    await page.goto(path);
    const count = await page.$$eval("a[href], button:not([hidden]), input, select, textarea", (els) =>
      els.filter((e) => e.getClientRects().length).length,
    );
    for (let i = 0; i < count; i++) {
      await page.keyboard.press("Tab");
      const focus = await page.evaluate(() => {
        const el = document.activeElement;
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return {
          what: el.outerHTML.slice(0, 80),
          style: cs.outlineStyle,
          width: parseFloat(cs.outlineWidth),
          onScreen: r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.width > 0,
        };
      });
      expect(focus.style, focus.what).not.toBe("none");
      expect(focus.width, focus.what).toBeGreaterThanOrEqual(3);
      expect(focus.onScreen, focus.what).toBe(true);
    }
  });

  for (const width of WIDTHS) {
    test(`${path} targets are at least 44 by 44 px at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const small = await page.$$eval("a[href], button, input, select, textarea, summary", (els) =>
        els
          .filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden")
          .filter((el) => {
            const r = el.getBoundingClientRect();
            if (r.right <= 0 || r.bottom <= 0) return false; // off-screen skip link
            if (r.width >= 44 - 0.5 && r.height >= 44 - 0.5) return false;
            // WCAG exception: a link inside a sentence of other text.
            const block = el.closest("p, li, dd, td");
            if (!block || getComputedStyle(el).display !== "inline") return true;
            let rest = block.textContent;
            for (const a of block.querySelectorAll("a, button")) rest = rest.replace(a.textContent, "");
            return rest.replace(/[\s·|,.;:→←–—-]/g, "").length < 10;
          })
          .map((el) => {
            const r = el.getBoundingClientRect();
            return `${el.textContent.trim().slice(0, 40)} (${Math.round(r.width)}×${Math.round(r.height)})`;
          }),
      );
      expect(small).toEqual([]);
    });
  }

  test(`${path} has no motion when reduced motion is requested`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    const moving = await page.$$eval("*", (els) =>
      els
        .map((el) => [el, getComputedStyle(el)])
        .filter(([, cs]) =>
          [...cs.transitionDuration.split(","), ...cs.animationDuration.split(",")].some(
            (d) => parseFloat(d) > 0.01,
          ) || cs.scrollBehavior === "smooth",
        )
        .map(([el]) => el.tagName.toLowerCase() + (el.className ? "." + el.className : "")),
    );
    expect(moving).toEqual([]);
  });
}

// The WCAG 1.4.12 test settings: text must stay readable, with nothing cut
// off, when a reader widens line, letter, word and paragraph spacing.
const TEXT_SPACING = `* { line-height: 1.5 !important; letter-spacing: 0.12em !important;
  word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }`;

/** Elements that hide part of their own content (scrolling boxes excepted). */
const clipped = (page) =>
  page.$$eval("body *", (els) =>
    els
      .filter((e) => e.getClientRects().length)
      .filter((e) => {
        const cs = getComputedStyle(e);
        const hides = (o) => o === "hidden" || o === "clip";
        return (hides(cs.overflowX) && e.scrollWidth > e.clientWidth + 1) ||
          (hides(cs.overflowY) && e.scrollHeight > e.clientHeight + 1);
      })
      .filter((e) => !(e.clientWidth <= 1 && e.clientHeight <= 1)) // visually hidden, read aloud
      .map((e) => `${e.tagName.toLowerCase()}.${e.className} (${e.scrollWidth}×${e.scrollHeight} in ${e.clientWidth}×${e.clientHeight})`),
  );

const noPageScroll = async (page) => {
  const { scroll, client } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(scroll).toBeLessThanOrEqual(client);
};

for (const path of PAGES) {
  for (const theme of THEMES.slice(0, 2)) {
    test(`${path} passes axe at 390px, theme ${theme.name}`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 900 });
      await useTheme(page, theme);
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(summarise(violations)).toEqual([]);
    });
  }

  test(`${path} reflows into 320px without scrolling sideways`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto(path);
    await noPageScroll(page);
    expect(await clipped(page)).toEqual([]);
  });

  for (const width of WIDTHS) {
    // The settings are added as a style tag, which the site's own policy
    // rightly blocks; it is turned off for this check only.
    test(`${path} keeps all its text with wider text spacing at ${width}px`, async ({ browser }) => {
      const context = await browser.newContext({ bypassCSP: true });
      const page = await context.newPage();
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await page.addStyleTag({ content: TEXT_SPACING });
      await noPageScroll(page);
      expect(await clipped(page)).toEqual([]);
      await context.close();
    });
  }

  test(`${path} skip link shows when focused and moves focus into the main content`, async ({ page }) => {
    await page.goto(path);
    await page.keyboard.press("Tab");
    const skip = page.locator(".skip-link");
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    // The next stop is the first one after the start of the main content
    // (in the footer, if the main content has no links).
    const { at, expected } = await page.evaluate(() => {
      const main = document.getElementById("main");
      const stops = [...document.querySelectorAll("a[href], button, input, select, textarea, [tabindex='0']")]
        .filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden");
      const first = stops.find((e) => main.compareDocumentPosition(e) & (Node.DOCUMENT_POSITION_FOLLOWING | Node.DOCUMENT_POSITION_CONTAINED_BY));
      return { at: document.activeElement.outerHTML.slice(0, 80), expected: first.outerHTML.slice(0, 80) };
    });
    expect(at).toBe(expected);
  });

  test(`${path} keeps focus outlines and box edges in forced colours`, async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto(path);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
    expect(outline).not.toBe("none");
    // Boxes drawn only with a background colour would vanish; each keeps a border.
    const boxes = await page.$$eval(
      ".scope, .limitations, .cite, .corrections, .data-table__scroll, .chart-frame, .code-block, .chip, .status, .pillar-card, .contact-card, .experiment, .instrument, .cite-box, .empty-state",
      (els) => els.filter((e) => getComputedStyle(e).borderTopStyle === "none").map((e) => e.className),
    );
    expect(boxes).toEqual([]);
  });
}

// axe needs scripts to run, so the page is served without its one inline
// script instead: the same page a visitor with scripts off gets.
test.describe("with the theme script removed", () => {
  for (const path of PAGES) {
    test(`${path} passes axe without its script`, async ({ page }) => {
      await page.route(`**${path}`, async (route) => {
        const response = await route.fetch();
        const body = (await response.text()).replace(/<script>[\s\S]*?<\/script>/g, "");
        await route.fulfill({ response, body });
      });
      await page.goto(path);
      await expect(page.locator("html")).not.toHaveClass(/\bjs\b/);
      await expect(page.locator("[data-theme-toggle]")).toBeHidden();
      const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(summarise(violations)).toEqual([]);
    });
  }
});
