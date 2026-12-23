import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { load as loadYaml } from "js-yaml";
import { parse } from "node-html-parser";
import { filesWith, text } from "../support/html.js";
import { cardAlt, cardStatus, cardText } from "../../lib/social-cards.js";
import { BUILDS } from "./paths.js";

// Link previews (Open Graph, which most sites that show previews read): each
// post has its own card, drawn by npm run social-image and kept in
// src/social/; every other page uses the one site-wide card.
const site = loadYaml(readFileSync("src/_data/site.yml", "utf8"));
const IMAGE = "/assets/social.png";
const POSTS = "src/writing/posts";
const cards = JSON.parse(readFileSync("src/social/cards.json", "utf8"));
const frontMatter = (file) => loadYaml(readFileSync(join(POSTS, file), "utf8").split(/^---$/m)[1]);

/** Width and height from a PNG's header. */
function pngSize(file) {
  const b = readFileSync(file);
  expect(b.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

describe("the post cards in src/social", () => {
  const posts = readdirSync(POSTS).filter((f) => f.endsWith(".md"));

  it.each(posts)("%s has a card that matches its title, pillar and format", (file) => {
    const data = frontMatter(file);
    const text = cardText({ ...data, pillar: site.pillars.find((p) => p.key === data.pillar) }, site);
    expect(cardStatus("src", file.replace(/\.md$/, ""), text)).toBe("ok");
  });

  it("holds no card for a post that no longer exists", () => {
    const slugs = posts.map((f) => f.replace(/\.md$/, ""));
    expect(Object.keys(cards).sort()).toEqual(slugs.sort());
    const images = readdirSync("src/social").filter((f) => f.endsWith(".png"));
    expect(images.sort()).toEqual(slugs.map((s) => `${s}.png`).sort());
  });
});

describe.each(Object.entries(BUILDS))("%s build", (_mode, dir) => {
  it("ships the site card as a 1200 by 630 PNG under 100 KB", () => {
    const file = join(dir, IMAGE);
    expect(pngSize(file)).toEqual([1200, 630]);
    expect(statSync(file).size).toBeLessThan(100 * 1024);
  });

  it("ships a card only for each post it publishes, so a draft's card never goes out", () => {
    const folder = join(dir, "assets/social");
    const shipped = existsSync(folder) ? readdirSync(folder).sort() : [];
    const built = readdirSync(POSTS)
      .map((f) => f.replace(/\.md$/, ""))
      .filter((slug) => existsSync(join(dir, "writing", slug, "index.html")));
    expect(shipped).toEqual(built.map((s) => `${s}.png`).sort());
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

    it("uses its card, by its full address, with its size and a text alternative", () => {
      const slug = file.split("/")[1];
      const image = isPost ? `/assets/social/${slug}.png` : IMAGE;
      expect(og("og:image")).toBe(site.url + image);
      expect(og("og:image:type")).toBe("image/png");
      expect(og("og:image:width")).toBe("1200");
      expect(og("og:image:height")).toBe("630");
      expect(og("og:image:alt")).toBe(isPost ? cardAlt(cards[slug]) : `${site.title}: ${site.description}`);
      expect(doc.querySelector('meta[name="twitter:card"]').getAttribute("content")).toBe("summary_large_image");
      if (isPost) {
        expect(cards[slug].title).toBe(og("og:title"));
        expect(pngSize(join(dir, image))).toEqual([1200, 630]);
        expect(statSync(join(dir, image)).size).toBeLessThan(100 * 1024);
      }
    });
  });
});
