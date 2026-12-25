import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "node-html-parser";
import { findForbidden } from "../../lib/forbidden.js";
import { HEAD_SCRIPT } from "../../lib/head-script.js";
import { GENERIC_PATTERNS, privateTerms } from "../support/forbidden-terms.js";
import { filesWith, text } from "../support/html.js";
import { BUILDS, SEARCH_PAGES, listFiles } from "./paths.js";

// Pages with the most to show come first: the tools, then the research.
const NAV = [
  ["Work", "/work/"],
  ["Research", "/research/"],
  ["Research log", "/log/"],
  ["Writing", "/writing/"],
  ["Talks", "/talks/"],
  ["About", "/about/"],
];
const BYLINE = "Sola Samuel, independent research";
const GITHUB = "https://github.com/solasamuel";
const LINKEDIN = "https://www.linkedin.com/in/sola-samuel-15a12918a";
const REMOTE = /^(https?:)?\/\//i;

// The footer date is written at build time, in the form "22 Dec 2026".
const buildDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
}).format(new Date());

describe.each(Object.entries(BUILDS))("%s build", (mode, dir) => {
  const pages = filesWith(dir, [".html"]).map(([f, src]) => [f, parse(src), src]);

  it("has pages to check", () => {
    expect(pages.length).toBeGreaterThan(0);
  });

  describe.each(pages.map(([f, doc, src]) => [f, doc, src]))("%s", (file, doc, src) => {
    it("declares language, viewport and a title", () => {
      expect(doc.querySelector("html").getAttribute("lang")).toBe("en");
      expect(doc.querySelector('meta[name="viewport"]')).not.toBeNull();
      expect(text(doc.querySelector("title"))).not.toBe("");
    });

    it("starts with a skip link to the main content", () => {
      const first = doc.querySelector("body").querySelector("a, button, input");
      expect(first.getAttribute("href")).toBe("#main");
      expect(text(first)).toBe("Skip to content");
      expect(doc.querySelectorAll("#main")).toHaveLength(1);
      expect(doc.querySelector("#main").tagName).toBe("MAIN");
    });

    it("has the wordmark, six navigation links and the theme button", () => {
      const header = doc.querySelector("header");
      expect(header.querySelector('a[href="/"]')).not.toBeNull();
      const links = header.querySelectorAll('nav[aria-label="Main"] a');
      expect(links.map((a) => [text(a), a.getAttribute("href")])).toEqual(NAV);
      expect(header.querySelectorAll("[aria-current]").length).toBeLessThanOrEqual(1);
      const button = header.querySelector("button[data-theme-toggle]");
      expect(button).not.toBeNull();
      expect(button.getAttribute("type")).toBe("button");
    });

    it("has the footer byline, build date and links", () => {
      const footer = doc.querySelector("footer");
      expect(text(footer)).toContain(`${BYLINE} · United Kingdom · Site last updated ${buildDate}`);
      const hrefs = footer.querySelectorAll("a").map((a) => [text(a), a.getAttribute("href")]);
      expect(hrefs).toEqual([
        ["RSS", "/feed.xml"],
        ["Disclosure policy", "/disclosure/"],
        ["Corrections", "/corrections/"],
        ["Source", "https://github.com/solasamuel/solasamuel.github.io"],
        ["GitHub", GITHUB],
        ["LinkedIn", LINKEDIN],
      ]);
    });

    it("runs only the inline theme script, in the head, and search on the Writing pages", () => {
      // The two places scripts are allowed: the theme script, and search.
      const scripts = doc.querySelectorAll("script");
      const search = SEARCH_PAGES[mode].includes(file);
      expect(scripts).toHaveLength(search ? 2 : 1);
      expect(scripts[0].getAttribute("src")).toBeUndefined();
      expect(scripts[0].parentNode.tagName).toBe("HEAD");
      expect(scripts[0].innerHTML).toBe(HEAD_SCRIPT);
      if (search) {
        expect(scripts[1].toString()).toBe('<script type="module" src="/assets/js/search.js"></script>');
        expect(scripts[1].parentNode.tagName).toBe("BODY");
      }
    });

    it("runs the theme script before the stylesheet and any content loads", () => {
      // Only the charset, the security policy (which must precede the script
      // it allows) and the viewport may come before it in <head>, so a stored
      // theme is applied before anything can be drawn.
      const head = doc.querySelector("head").childNodes.filter((n) => n.nodeType === 1);
      const scriptAt = head.findIndex((n) => n.tagName === "SCRIPT");
      const before = head.slice(0, scriptAt).map((n) => n.toString());
      expect(before).toHaveLength(3);
      expect(before[0]).toBe('<meta charset="utf-8">');
      expect(before[1]).toMatch(/^<meta http-equiv="Content-Security-Policy" content="[^"]+">$/);
      expect(before[2]).toBe('<meta name="viewport" content="width=device-width, initial-scale=1">');
      const sheetAt = head.findIndex((n) => n.tagName === "LINK" && n.getAttribute("rel") === "stylesheet");
      expect(sheetAt).toBeGreaterThan(scriptAt);
    });

    it("uses only the one stylesheet, with no inline styles", () => {
      expect(doc.querySelectorAll("style")).toHaveLength(0);
      expect(src).not.toMatch(/\sstyle\s*=/i);
      const sheets = doc.querySelectorAll('link[rel="stylesheet"]').map((l) => l.getAttribute("href"));
      expect(sheets).toEqual(["/assets/css/site.css"]);
    });

    it("loads no font, script, style or image from another host", () => {
      const refs = [
        ...doc.querySelectorAll("link").map((l) => l.getAttribute("href")),
        ...doc.querySelectorAll("script, img, source, video, audio, iframe, embed, track")
          .map((e) => e.getAttribute("src")),
        ...doc.querySelectorAll("img, source").map((e) => e.getAttribute("srcset")),
        ...doc.querySelectorAll("object").map((e) => e.getAttribute("data")),
        ...[...src.matchAll(/url\(\s*['"]?([^'")]+)/g)].map((m) => m[1]),
      ].filter(Boolean);
      // Feeds and the canonical address may name the site's own domain.
      const remote = refs.filter((r) => REMOTE.test(r) && !r.startsWith("https://solasamuel.github.io/"));
      expect(remote).toEqual([]);
    });
  });

  it("loads no remote url() from any stylesheet", () => {
    for (const [file, css] of filesWith(dir, [".css"])) {
      const remote = [...css.matchAll(/url\(\s*['"]?([^'")]+)/g)].map((m) => m[1]).filter((u) => REMOTE.test(u));
      expect(remote, file).toEqual([]);
    }
  });

  it("ships at most four font files, each one referenced by the stylesheet", () => {
    const fonts = listFiles(dir).filter((f) => /\.(woff2?|ttf|otf)$/.test(f));
    expect(fonts.length).toBeGreaterThan(0);
    expect(fonts.length).toBeLessThanOrEqual(4);
    const [[, css]] = filesWith(dir, ["site.css"]);
    for (const f of fonts) expect(css).toContain("/" + f);
    for (const m of css.matchAll(/url\(\s*['"]?([^'")]+\.woff2)/g)) {
      expect(existsSync(join(dir, m[1]))).toBe(true);
    }
  });

  it("contains none of the forbidden terms from the content rules", () => {
    const hits = filesWith(dir, [".html", ".xml", ".txt", ".css"]).flatMap(([file, body]) =>
      findForbidden(body, GENERIC_PATTERNS, []).map((h) => `${file}: ${h.name} "${h.match}"`),
    );
    expect(hits).toEqual([]);
  });

  it.skipIf(privateTerms().length === 0)(
    "contains none of the private forbidden terms (FORBIDDEN_TERMS or .forbidden-terms)",
    () => {
      const terms = privateTerms();
      const hits = filesWith(dir, [".html", ".xml", ".txt", ".css"]).flatMap(([file, body]) =>
        findForbidden(body, [], terms).map((h) => `${file}: private term ${h.index}`),
      );
      // Report positions only, so a failure never prints a private term.
      expect(hits).toEqual([]);
    },
  );
});

describe.each(Object.entries(BUILDS))("%s build, across pages", (_mode, dir) => {
  it("gives every page its own title", () => {
    const titles = filesWith(dir, [".html"]).map(([f, src]) => [f, text(parse(src).querySelector("title"))]);
    const seen = new Map();
    const repeats = titles.filter(([f, t]) => (seen.has(t) ? true : (seen.set(t, f), false)))
      .map(([f, t]) => `${f} repeats "${t}" from ${seen.get(t)}`);
    expect(repeats).toEqual([]);
  });
});
