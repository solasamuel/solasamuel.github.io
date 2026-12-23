import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { load as loadYaml } from "js-yaml";
import { parse } from "node-html-parser";
import { filesWith, text } from "../support/html.js";
import { BUILDS } from "./paths.js";

// One site-wide card for link previews (Open Graph, which most sites that
// show previews read). Per-post cards come later, if asked for.
const site = loadYaml(readFileSync("src/_data/site.yml", "utf8"));
const IMAGE = "/assets/social.png";

/** Width and height from a PNG's header. */
function pngSize(file) {
  const b = readFileSync(file);
  expect(b.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

describe.each(Object.entries(BUILDS))("%s build", (_mode, dir) => {
  it("ships the card as a 1200 by 630 PNG under 100 KB", () => {
    const file = join(dir, IMAGE);
    expect(pngSize(file)).toEqual([1200, 630]);
    expect(statSync(file).size).toBeLessThan(100 * 1024);
  });

  const pages = filesWith(dir, [".html"]).map(([f, src]) => [f, parse(src)]);

  describe.each(pages)("%s", (file, doc) => {
    const og = (p) => doc.querySelector(`meta[property="${p}"]`)?.getAttribute("content");
    const isPost = /^writing\/(?!security\/|instruments\/|private-ai\/)[^/]+\/index\.html$/.test(file);

    it("names the site, page, description and address for link previews", () => {
      expect(og("og:site_name")).toBe(site.title);
      const title = text(doc.querySelector("title"));
      expect(title.endsWith(site.title)).toBe(true);
      expect(og("og:title")).toBe(title === site.title ? site.title : title.slice(0, -` · ${site.title}`.length));
      expect(og("og:description")).toBe(doc.querySelector('meta[name="description"]').getAttribute("content"));
      expect(og("og:url")).toBe(doc.querySelector('link[rel="canonical"]').getAttribute("href"));
    });

    it("marks posts as articles and other pages as the website", () => {
      expect(og("og:type")).toBe(isPost ? "article" : "website");
      if (isPost) {
        expect(og("article:published_time")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(og("article:modified_time")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    });

    it("uses the one site-wide card, by its full address, with its size and a text alternative", () => {
      expect(og("og:image")).toBe(site.url + IMAGE);
      expect(og("og:image:type")).toBe("image/png");
      expect(og("og:image:width")).toBe("1200");
      expect(og("og:image:height")).toBe("630");
      expect(og("og:image:alt")).toBe(`${site.title}: ${site.description}`);
      expect(doc.querySelector('meta[name="twitter:card"]').getAttribute("content")).toBe("summary_large_image");
    });
  });
});
