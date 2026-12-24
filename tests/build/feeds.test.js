import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { XMLParser, XMLValidator } from "fast-xml-parser";
import { BUILDS, listFiles } from "./paths.js";

const SITE = "https://solasamuel.github.io";
const POST = `${SITE}/writing/integrated-gpu-prompt-speed/`;
const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@" });
const read = (dir, file) => readFileSync(join(dir, file), "utf8");
const list = (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
// RFC 822 dates as RSS 2.0 requires, e.g. "Sat, 09 Jan 2027 00:00:00 +0000".
const RFC822 = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}:\d{2} (\+0000|GMT)$/;

describe.each(Object.entries(BUILDS))("RSS feed, %s build", (mode, dir) => {
  const xml = read(dir, "feed.xml");
  const rss = parser.parse(xml).rss;
  const items = list(rss?.channel?.item);

  it("is well-formed XML", () => {
    expect(XMLValidator.validate(xml)).toBe(true);
  });

  it("is RSS 2.0 with the required channel elements and a self link", () => {
    expect(rss["@version"]).toBe("2.0");
    const ch = rss.channel;
    expect(ch.title).toBe("Sola Samuel, independent research");
    expect(ch.link).toBe(`${SITE}/writing/`);
    expect(typeof ch.description).toBe("string");
    expect(ch.language).toBe("en-gb");
    expect(ch.lastBuildDate).toMatch(RFC822);
    expect(ch["atom:link"]["@href"]).toBe(`${SITE}/feed.xml`);
    expect(ch["atom:link"]["@rel"]).toBe("self");
  });

  it(mode === "production" ? "has no items while every post is a draft" : "lists the draft post", () => {
    if (mode === "production") {
      expect(items).toEqual([]);
      return;
    }
    expect(items).toHaveLength(1);
    const [item] = items;
    expect(item.title).toBe("A 2016 integrated GPU reads prompts six times faster than its CPU");
    expect(item.link).toBe(POST);
    expect(item.guid["#text"]).toBe(POST);
    expect(item.guid["@isPermaLink"]).toBe("true");
    expect(item.pubDate).toMatch(RFC822);
    expect(item.pubDate).toContain("09 Jan 2027");
    expect(item.description).toContain("Here is why, and how to check it on your own machine.");
  });

  it("uses only absolute links to this site inside item content", () => {
    for (const item of items) {
      const hrefs = [...String(item.description).matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
      for (const h of hrefs) expect(h, h).toMatch(/^(https:\/\/|mailto:|#)/);
    }
  });
});

describe.each(Object.entries(BUILDS))("sitemap, %s build", (mode, dir) => {
  const xml = read(dir, "sitemap.xml");
  const urls = list(parser.parse(xml).urlset?.url);
  const locs = urls.map((u) => u.loc);

  it("is a well-formed sitemap", () => {
    expect(XMLValidator.validate(xml)).toBe(true);
    expect(parser.parse(xml).urlset["@xmlns"]).toBe("http://www.sitemaps.org/schemas/sitemap/0.9");
  });

  it("lists every built page once, by absolute address, and nothing else", () => {
    const pages = listFiles(dir)
      .filter((f) => f.endsWith("index.html"))
      .map((f) => `${SITE}/${f.replace(/index\.html$/, "")}`)
      .sort();
    expect([...locs].sort()).toEqual(pages);
    expect(new Set(locs).size).toBe(locs.length);
    for (const loc of locs) {
      expect(existsSync(join(dir, loc.slice(SITE.length), "index.html")), loc).toBe(true);
    }
  });

  it("gives each entry a valid last-modified date", () => {
    for (const u of urls) expect(u.lastmod, u.loc).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it(mode === "production" ? "leaves out drafts" : "includes the draft for preview", () => {
    expect(locs.includes(POST)).toBe(mode !== "production");
  });
});

describe.each(Object.entries(BUILDS))("research log feed, %s build", (mode, dir) => {
  const xml = read(dir, "log/feed.xml");
  const rss = parser.parse(xml).rss;
  const items = list(rss?.channel?.item);

  it("is well-formed RSS 2.0 with a self link", () => {
    expect(XMLValidator.validate(xml)).toBe(true);
    expect(rss["@version"]).toBe("2.0");
    const ch = rss.channel;
    expect(ch.title).toBe("Research log · Sola Samuel, independent research");
    expect(ch.link).toBe(`${SITE}/log/`);
    expect(ch.description).toBe(
      "A dated record of what was done and observed, written as it happens. Entries are not edited afterwards; mistakes are corrected in a later entry.",
    );
    expect(ch.language).toBe("en-gb");
    expect(ch.lastBuildDate).toMatch(RFC822);
    expect(ch["atom:link"]["@href"]).toBe(`${SITE}/log/feed.xml`);
  });

  it("has one item per entry, newest first, titled by date and tag and linked to its place on the year page", () => {
    expect(items).toHaveLength(13);
    const [first] = items;
    const last = items.at(-1);
    expect(first.title).toBe("24 Dec 2026 · #llmtap");
    expect(first.description).toBe(
      "llmtap redeployed on the server at commit 2659475. Requests now carry an agent label, and a streamed reply with no usage figures is stored as unknown, not zero.",
    );
    expect(first.link).toBe(`${SITE}/log/2026/#log-2026-12-24-2`);
    expect(first.guid["#text"]).toBe(first.link);
    expect(first.guid["@isPermaLink"]).toBe("true");
    expect(first.pubDate).toMatch(RFC822);
    expect(first.pubDate).toContain("24 Dec 2026");
    expect(last.link).toBe(`${SITE}/log/2026/#log-2026-12-20-1`);
    expect(new Set(items.map((i) => i.link)).size).toBe(13);
  });
});
