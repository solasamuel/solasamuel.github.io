import { describe, expect, it } from "vitest";
import { page, text } from "../support/html.js";
import { BUILDS } from "./paths.js";

const FILTERS = [
  ["All", "/writing/"],
  ["Agent security", "/writing/security/"],
  ["Instruments", "/writing/instruments/"],
  ["Private AI", "/writing/private-ai/"],
];
const INTRO =
  "Benchmarks, engineering notes and research results, newest first. Each piece states what it shows and what it does not.";

const filters = (doc) =>
  doc.querySelectorAll('nav[aria-label="Filter by pillar"] a').map((a) => ({
    label: text(a.querySelector(".filter__label")),
    count: text(a.querySelector(".filter__count")),
    href: a.getAttribute("href"),
    current: a.getAttribute("aria-current") ?? null,
  }));

describe.each(Object.entries(BUILDS))("writing pages, %s build", (mode, dir) => {
  const dev = mode === "development";

  describe.each(FILTERS)("%s (%s)", (label, url) => {
    const doc = page(dir, url);
    const main = doc.querySelector("main");

    it("has the heading and introduction from the design", () => {
      expect(text(main.querySelector("h1"))).toBe("Writing");
      expect(text(main.querySelector(".page-intro"))).toBe(INTRO);
    });

    it("is a distinct page with its own title", () => {
      const title = text(doc.querySelector("title"));
      expect(title).toBe(
        label === "All" ? "Writing · Sola Samuel, independent research" : `Writing: ${label} · Sola Samuel, independent research`,
      );
    });

    // With nothing published there is nothing to filter, so no row of zeros.
    it("filters with plain links, marking this page as current, with real counts, once anything is published", () => {
      const expected = !dev ? [] : FILTERS.map(([l, href]) => ({
        label: l,
        count: dev && (l === "All" || l === "Private AI") ? "1" : "0",
        href,
        current: href === url ? "page" : null,
      }));
      expect(filters(doc)).toEqual(expected);
      expect(doc.querySelector('nav[aria-label="Main"] a[href="/writing/"]').getAttribute("aria-current")).toBe(
        url === "/writing/" ? "page" : "true",
      );
    });

    // Search appears once there is a post to find (search.test.js covers it).
    it(dev ? "has the search form and no other form" : "has no search field, and no form at all", () => {
      expect(doc.querySelectorAll("form").map((f) => f.getAttribute("role"))).toEqual(dev ? ["search"] : []);
      expect(doc.querySelectorAll("input")).toHaveLength(dev ? 1 : 0);
    });

    const listed = dev && (label === "All" || label === "Private AI");
    it(listed ? "lists the draft post" : "shows the empty state", () => {
      const items = main.querySelectorAll("ol.post-list > li");
      if (!listed) {
        expect(items).toHaveLength(0);
        const empty = main.querySelector(".empty-state");
        const where = "Until then, the research log is the dated record of the work and the Work page describes the tools.";
        expect(text(empty)).toBe(
          label === "All"
            ? `No pieces published yet. Pieces will be listed here, newest first. ${where}`
            : `Nothing published in this pillar yet. Pieces will be listed here, newest first. ${where}`,
        );
        expect(empty.querySelectorAll("a").map((a) => a.getAttribute("href"))).toEqual(["/log/", "/work/"]);
        expect(text(main.querySelector(".list-count"))).toBe("0 pieces · RSS feed");
        return;
      }
      expect(items).toHaveLength(1);
      const item = items[0];
      expect(text(item.querySelector("time"))).toBe("9 Jan 2027");
      expect(item.querySelector("time").getAttribute("datetime")).toBe("2027-01-09");
      expect(text(item.querySelector(".chip"))).toBe("benchmark");
      const link = item.querySelector("h2 a");
      expect(text(link)).toBe("A 2016 integrated GPU reads prompts six times faster than its CPU");
      expect(link.getAttribute("href")).toBe("/writing/integrated-gpu-prompt-speed/");
      // The list line is the post's summary, as in the design.
      expect(text(item.querySelector(".post-item__summary"))).toBe(
        "Prompt reading is limited by arithmetic, which an old graphics chip has more of. Generation barely moves.",
      );
      expect(text(item.querySelector(".post-item__pillar"))).toBe("Private AI");
      expect(text(main.querySelector(".list-count"))).toBe("1 piece · RSS feed");
    });

    it("links to the RSS feed", () => {
      expect(main.querySelector('.list-count a[href="/feed.xml"]')).not.toBeNull();
    });
  });
});
