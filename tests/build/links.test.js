import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "node-html-parser";
import { filesWith } from "../support/html.js";
import { BUILDS } from "./paths.js";
import { PENDING } from "./pending.js";

const SITE = "https://solasamuel.github.io";
// External hosts a page may link to: GitHub (profile and project
// repositories), LinkedIn and the DOI resolver.
const ALLOWED_HOSTS = new Set(["github.com", "www.linkedin.com", "doi.org"]);

const target = (dir, path) => join(dir, path.endsWith("/") ? `${path}index.html` : path);

describe.each(Object.entries(BUILDS))("%s build", (_mode, dir) => {
  const pages = filesWith(dir, [".html"]).map(([file, src]) => [`/${file}`.replace(/index\.html$/, ""), parse(src)]);
  const refs = pages.flatMap(([from, doc]) =>
    doc
      .querySelectorAll("a[href], link[href], img[src], script[src], source[src]")
      .map((el) => [from, el.getAttribute("href") ?? el.getAttribute("src")]),
  );
  const idsCache = new Map();
  const ids = (file) => {
    if (!idsCache.has(file)) {
      const doc = parse(readFileSync(file, "utf8"));
      idsCache.set(file, new Set(doc.querySelectorAll("[id]").map((e) => e.getAttribute("id"))));
    }
    return idsCache.get(file);
  };

  it("has no broken internal links or fragments", () => {
    const broken = [];
    for (const [from, href] of refs) {
      if (/^(mailto|tel):/.test(href)) continue;
      let url;
      try {
        url = new URL(href, SITE + from);
      } catch {
        broken.push(`${from} → ${href} (not a URL)`);
        continue;
      }
      if (url.origin !== SITE) continue;
      const path = decodeURIComponent(url.pathname);
      if (PENDING.has(path)) continue;
      const file = target(dir, path);
      if (!existsSync(file)) {
        broken.push(`${from} → ${href}`);
        continue;
      }
      if (url.hash && file.endsWith(".html") && !ids(file).has(decodeURIComponent(url.hash.slice(1)))) {
        broken.push(`${from} → ${href} (no such fragment)`);
      }
    }
    expect(broken).toEqual([]);
  });

  it("links only to allowed external hosts, over https", () => {
    const outside = refs
      .map(([from, href]) => [from, href])
      .filter(([, href]) => /^(https?:)?\/\//i.test(href) && !href.startsWith(SITE + "/"))
      .filter(([, href]) => {
        const url = new URL(href, SITE);
        return url.protocol !== "https:" || !ALLOWED_HOSTS.has(url.hostname);
      })
      .map(([from, href]) => `${from} → ${href}`);
    expect(outside).toEqual([]);
  });
});
