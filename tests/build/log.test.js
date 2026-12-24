import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { load as loadYaml } from "js-yaml";
import { page, text } from "../support/html.js";
import { BUILDS } from "./paths.js";

const log2026 = loadYaml(readFileSync("src/_data/log/2026.yml", "utf8"));
const INTRO =
  "A dated record of what was done and observed, written as it happens. Entries are not edited afterwards; mistakes are corrected in a later entry.";
const short = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

describe.each(Object.entries(BUILDS))("research log, %s build", (mode, dir) => {
  describe.each([
    ["/log/", "Research log · Sola Samuel, independent research", null, "page"],
    ["/log/2026/", "Research log: 2026 · Sola Samuel, independent research", "page", "true"],
  ])("%s", (url, title, yearCurrent, navCurrent) => {
    const doc = page(dir, url);
    const main = doc.querySelector("main");

    it("has the heading, introduction and its own title", () => {
      expect(text(main.querySelector("h1"))).toBe("Research log");
      expect(text(main.querySelector(".page-intro"))).toBe(INTRO);
      expect(text(doc.querySelector("title"))).toBe(title);
      expect(doc.querySelector('nav[aria-label="Main"] a[href="/log/"]').getAttribute("aria-current")).toBe(navCurrent);
    });

    it("lists only years that have entries, as plain links", () => {
      const years = doc.querySelectorAll('nav[aria-label="Years"] a');
      expect(years.map((a) => [text(a), a.getAttribute("href"), a.getAttribute("aria-current") ?? null])).toEqual([
        ["2026", "/log/2026/", yearCurrent],
      ]);
    });

    it("groups entries under a month heading", () => {
      expect(main.querySelectorAll("h2").map(text)).toEqual(["December 2026"]);
    });

    it("shows every entry from the log data, newest first, with short date and tag", () => {
      const entries = main.querySelectorAll("ol.log-list > li.log-entry");
      expect(entries.map((e) => text(e.querySelector("p")))).toEqual(log2026.map((e) => e.text));
      expect(entries.map((e) => text(e.querySelector("time")))).toEqual(log2026.map((e) => short(e.date)));
      expect(entries.map((e) => e.querySelector("time").getAttribute("datetime"))).toEqual(log2026.map((e) => e.date));
      expect(entries.map((e) => text(e.querySelector(".log-entry__tag")))).toEqual(log2026.map((e) => `#${e.tag}`));
    });

    it("gives every entry a stable id to link to", () => {
      const ids = main.querySelectorAll("li.log-entry").map((e) => e.getAttribute("id"));
      expect(ids).toEqual([
        "log-2026-12-24-2",
        "log-2026-12-24-1",
        "log-2026-12-23-4",
        "log-2026-12-23-3",
        "log-2026-12-23-2",
        "log-2026-12-23-1",
        "log-2026-12-22-3",
        "log-2026-12-22-2",
        "log-2026-12-22-1",
        "log-2026-12-21-2",
        "log-2026-12-21-1",
        "log-2026-12-20-2",
        "log-2026-12-20-1",
      ]);
    });

    it("counts the entries and links the log feed, also from the head", () => {
      expect(text(main.querySelector(".list-count"))).toBe("13 entries · RSS feed for the log");
      expect(main.querySelector('.list-count a[href="/log/feed.xml"]')).not.toBeNull();
      const alt = doc.querySelector('link[rel="alternate"][href="/log/feed.xml"]');
      expect(alt?.getAttribute("type")).toBe("application/rss+xml");
      expect(alt?.getAttribute("title")).toBe("Research log");
    });
  });

  it("is the same in both builds, since log entries are never drafts", () => {
    expect(text(page(dir, "/log/").querySelector("main"))).toBe(
      text(page(BUILDS.development, "/log/").querySelector("main")),
    );
  });

  it("is linked from Home", () => {
    expect(page(dir, "/").querySelector('main a[href="/log/"]')).not.toBeNull();
  });
});
