import { existsSync, readdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "node-html-parser";
import { filesWith, page, text } from "../support/html.js";
import { BUILDS, SEARCH_PAGES, listFiles } from "./paths.js";

// Search on the Writing pages, from a Pagefind index of the published posts,
// built with the site. Without scripts the field is hidden (see the browser
// tests); without published posts there is nothing to search and no field.
const POST = "/writing/integrated-gpu-prompt-speed/";
const PILLARS = { "writing/index.html": null, "writing/instruments/index.html": "instruments",
  "writing/private-ai/index.html": "private-ai", "writing/security/index.html": "security" };

/** The address of each page in the Pagefind index. */
function indexedUrls(dir) {
  const frag = join(dir, "pagefind", "fragment");
  return readdirSync(frag).map((f) => {
    const raw = gunzipSync(readFileSync(join(frag, f))).toString("utf8");
    return JSON.parse(raw.slice(raw.indexOf("{"))).url;
  }).sort();
}

describe("development build, which has a post", () => {
  const dir = BUILDS.development;

  it.each(SEARCH_PAGES.development)("%s has the design's search field", (file) => {
    const doc = parse(readFileSync(join(dir, file), "utf8"));
    const form = doc.querySelector('form[role="search"]');
    expect(form).not.toBeNull();
    expect(form.classList.contains("search")).toBe(true);
    const input = form.querySelector('input[type="search"]');
    const label = form.querySelector(`label[for="${input.getAttribute("id")}"]`);
    expect(text(label)).toBe("Search writing");
    expect(input.getAttribute("placeholder")).toBe("e.g. redaction");
    expect(form.getAttribute("data-search-pillar") ?? null).toBe(PILLARS[file]);
    // Results replace the list while there is a query; the status is announced.
    expect(doc.querySelector("[data-search-list]")).not.toBeNull();
    expect(doc.querySelector("[data-search-results]").hasAttribute("hidden")).toBe(true);
    expect(doc.querySelector('[data-search-status][role="status"]')).not.toBeNull();
  });

  it("puts the field beside the pillar filter, as in the design", () => {
    const tools = page(dir, "/writing/").querySelector(".writing-tools");
    expect(tools.childNodes.filter((n) => n.nodeType === 1).map((n) => n.tagName)).toEqual(["NAV", "FORM"]);
  });

  it("indexes the posts and nothing else", () => {
    expect(indexedUrls(dir)).toEqual([POST]);
  });

  it("indexes each post's article, with its pillar to filter on and the details results show", () => {
    const doc = page(dir, POST);
    const body = doc.querySelector("[data-pagefind-body]");
    expect(body.tagName).toBe("MAIN");
    expect(body.getAttribute("data-pagefind-filter")).toBe("pillar:private-ai");
    const meta = body.querySelectorAll("[data-pagefind-meta]");
    expect(meta.map((m) => m.getAttribute("data-pagefind-meta"))).toEqual([
      "date:9 Jan 2027", "iso:2027-01-09", "format:benchmark", "pillar:Private AI",
    ]);
    for (const m of meta) {
      expect(m.hasAttribute("hidden")).toBe(true);
      expect(m.textContent).toBe("");
    }
    // Boilerplate that would match every search is left out.
    for (const s of [".cite", ".corrections"]) {
      expect(doc.querySelector(s).hasAttribute("data-pagefind-ignore"), s).toBe(true);
    }
  });

  it("ships Pagefind's search files but none of its ready-made interfaces", () => {
    const files = listFiles(join(dir, "pagefind"));
    expect(files).toContain("pagefind.js");
    expect(files.filter((f) => /-ui\.|highlight/.test(f))).toEqual([]);
  });

  it("ships the search script", () => {
    expect(existsSync(join(dir, "assets/js/search.js"))).toBe(true);
  });
});

describe("production build, which has no published posts yet", () => {
  const dir = BUILDS.production;

  it("has no search field, script or index", () => {
    for (const [file, src] of filesWith(dir, [".html"])) {
      expect(src, file).not.toContain('role="search"');
      expect(src, file).not.toContain("search.js");
    }
    expect(existsSync(join(dir, "pagefind"))).toBe(false);
  });
});
