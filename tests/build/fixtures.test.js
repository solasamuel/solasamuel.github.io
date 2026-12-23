// Builds a copy of the site with extra posts from tests/fixtures, to check
// behaviour the real content does not exercise.
import { execFileSync } from "node:child_process";
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { page, text } from "../support/html.js";

const ROOT = ".cache/test/fixtures";

function buildWith(name, fixtureDir, env = {}) {
  const dir = join(ROOT, name);
  rmSync(dir, { recursive: true, force: true });
  cpSync("src", join(dir, "src"), { recursive: true });
  for (const f of readdirSync(fixtureDir)) {
    if (f === "social") continue;
    cpSync(join(fixtureDir, f), join(dir, "src/writing/posts", f));
  }
  // A fixture's own link-preview cards: images copied, records merged.
  const social = join(fixtureDir, "social");
  for (const f of readdirSync(fixtureDir).includes("social") ? readdirSync(social) : []) {
    if (f !== "cards.json") cpSync(join(social, f), join(dir, "src/social", f));
  }
  if (readdirSync(fixtureDir).includes("social")) {
    const records = join(dir, "src/social/cards.json");
    const merged = { ...JSON.parse(readFileSync(records, "utf8")), ...JSON.parse(readFileSync(join(social, "cards.json"), "utf8")) };
    writeFileSync(records, JSON.stringify(merged, null, 2));
  }
  const out = join(dir, "out");
  try {
    execFileSync("npx", ["@11ty/eleventy", `--input=${dir}/src`, `--output=${out}`, "--quiet"], {
      encoding: "utf8",
      stdio: "pipe",
      env: { ...process.env, ...env },
    });
    return { ok: true, out };
  } catch (e) {
    return { ok: false, out, log: `${e.stdout}\n${e.stderr}` };
  }
}

describe("a post with a missing required field", () => {
  let result;
  beforeAll(() => {
    result = buildWith("invalid", "tests/fixtures/invalid");
  });

  it("stops the build, naming the file and the field", () => {
    expect(result.ok).toBe(false);
    expect(result.log).toContain("fixture-missing-limitations.md");
    expect(result.log).toContain("limitations is required");
  });
});

describe("components on fixture posts", () => {
  let out;
  beforeAll(() => {
    const result = buildWith("valid", "tests/fixtures/posts");
    if (!result.ok) throw new Error(result.log);
    out = result.out;
  });
  const older = () => page(out, "/writing/fixture-older/");
  const newer = () => page(out, "/writing/fixture-newer/");

  it("shows an inert payload as text, with no link or image from it", () => {
    const main = older().querySelector("main");
    const block = main.querySelector("figure.inert");
    expect(block.querySelector("pre").textContent).toBe(
      "%% [EXAMPLE PAYLOAD TEXT, SYNTHETIC] %%\n![](http://canary.test/[CANARY-ID])\n\n[click me](https://example.test/x) <img src=x>",
    );
    expect(main.querySelectorAll('img, a[href*="example.test"], a[href*="canary"]')).toHaveLength(0);
    expect(text(main.querySelector(".prose"))).toContain("After the block.");
  });

  it("omits the cite block when there is no DOI, and shows it when there is", () => {
    expect(older().querySelector('section[aria-label="Cite this"]')).toBeNull();
    const cite = newer().querySelector('section[aria-label="Cite this"]');
    expect(text(cite.querySelector("p"))).toBe("Samuel, S. (2026). Fixture post, newer. doi:10.5281/zenodo.0000001");
    expect(cite.querySelector("a").getAttribute("href")).toBe("https://doi.org/10.5281/zenodo.0000001");
  });

  it("lists corrections with their dates and count", () => {
    const note = older().querySelector('section[aria-label="Corrections"]');
    expect(text(note.querySelector("h2"))).toBe("Corrections · 2");
    expect(note.querySelectorAll("li").map((li) => text(li))).toEqual([
      "2 Nov 2026 First correction.",
      "3 Nov 2026 Second correction.",
    ]);
  });

  it("collects every post's corrections on the Corrections page, newest first, linked to the post", () => {
    const made = page(out, "/corrections/").querySelector('section[aria-labelledby="made-h"]');
    const items = made.querySelectorAll("li");
    expect(items.map((li) => text(li))).toEqual([
      "3 Nov 2026 Fixture post, older: Second correction.",
      "2 Nov 2026 Fixture post, older: First correction.",
    ]);
    expect(items[0].querySelector("a").getAttribute("href")).toBe("/writing/fixture-older/");
    expect(items[0].querySelector("time").getAttribute("datetime")).toBe("2026-11-03");
  });

  it("links to the previous and next posts by date", () => {
    const links = (doc) =>
      doc.querySelectorAll('nav[aria-label="More writing"] a').map((a) => [text(a), a.getAttribute("href")]);
    expect(links(older())).toEqual([["Next → Fixture post, newer", "/writing/fixture-newer/"]]);
    expect(links(newer())).toEqual([
      ["← Previous Fixture post, older", "/writing/fixture-older/"],
      [
        "Next → A 2016 integrated GPU reads prompts six times faster than its CPU",
        "/writing/integrated-gpu-prompt-speed/",
      ],
    ]);
  });
});

// The fixture posts have no link-preview card of their own in src/social.
describe("a post without its card", () => {
  it("falls back to the site card in a development build", () => {
    const result = buildWith("no-card", "tests/fixtures/posts", { ELEVENTY_ENV: "development" });
    if (!result.ok) throw new Error(result.log);
    const og = page(result.out, "/writing/fixture-older/").querySelector('meta[property="og:image"]');
    expect(og.getAttribute("content")).toMatch(/\/assets\/social\.png$/);
    expect(result.log ?? "").not.toContain("Error");
  });

  it("stops a production build, naming the post and the command that draws it", () => {
    const result = buildWith("no-card-prod", "tests/fixtures/posts", { ELEVENTY_ENV: "production" });
    expect(result.ok).toBe(false);
    // The build stops at the first post it finds without a card.
    expect(result.log).toMatch(/card for fixture-(older|newer) is missing/);
    expect(result.log).toContain("npm run social-image");
  });

  it("stops a production build when a card no longer matches its post", () => {
    const result = buildWith("stale-card-prod", "tests/fixtures/stale-card", { ELEVENTY_ENV: "production" });
    expect(result.ok).toBe(false);
    expect(result.log).toContain("fixture-stale");
    expect(result.log).toContain("out of date");
  });
});
