import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { load as loadYaml } from "js-yaml";
import { page, text } from "../support/html.js";
import { BUILDS } from "./paths.js";

const log2026 = loadYaml(readFileSync("src/_data/log/2026.yml", "utf8"));

describe.each(Object.entries(BUILDS))("home page, %s build", (_mode, dir) => {
  const doc = page(dir, "/");
  const section = (label) => doc.querySelector(`section[aria-labelledby="${label}"]`);

  it("states what the site is about, copied from the design", () => {
    expect(text(doc.querySelector("h1"))).toBe(
      "I measure how AI assistants that read your private data can be turned against you, and I build the open tools to test it.",
    );
    expect(text(doc.querySelector(".lead"))).toBe(
      "Software engineer by trade. I build scientific and decision-support software for a living, and I bring the same habits to AI security: state the method, show the numbers, publish what failed.",
    );
    const byline = doc.querySelector(".intro-byline");
    expect(text(byline)).toBe("Sola Samuel, independent research · About and contact");
    expect(byline.querySelector("a").getAttribute("href")).toBe("/about/");
  });

  it("has one pillar card per pillar, linking to its writing page", () => {
    const cards = section("pillars-h").querySelectorAll(".pillar-card");
    expect(
      cards.map((c) => [
        text(c.querySelector(".pillar-card__num")),
        text(c.querySelector("h3")),
        c.querySelector("a").getAttribute("href"),
      ]),
    ).toEqual([
      ["01", "Agent security, measured", "/writing/security/"],
      ["02", "Instruments", "/writing/instruments/"],
      ["03", "Private AI under real constraints", "/writing/private-ai/"],
    ]);
    expect(text(cards[2])).toContain(
      "JALINGO, a private multi-agent assistant on a damaged 2016 laptop with 8 GB of memory and no discrete GPU, with honest benchmarks.",
    );
  });

  it("shows Latest writing only when a post is built: the draft in development, none in production", () => {
    const latest = section("latest-h");
    if (_mode === "production") {
      expect(latest).toBeNull();
      return;
    }
    const card = latest.querySelector("a.latest");
    expect(card.getAttribute("href")).toBe("/writing/integrated-gpu-prompt-speed/");
    expect(text(card.querySelector(".latest__title"))).toBe(
      "A 2016 integrated GPU reads prompts six times faster than its CPU",
    );
    expect(text(card.querySelector(".latest__meta"))).toBe(
      "benchmark 9 Jan 2027 · Private AI under real constraints",
    );
    expect(text(card.querySelector(".latest__standfirst"))).toBe(
      "On a nine-year-old laptop, moving llama.cpp's prompt processing from the CPU to the built-in Radeon graphics through Vulkan took it from about 6.5 to about 40 tokens a second. Generation barely moved. Here is why, and how to check it on your own machine.",
    );
    expect(latest.querySelector('a[href="/writing/"]')).not.toBeNull();
  });

  it("shows the three newest log entries from the log data, with full dates", () => {
    const entries = section("log-h").querySelectorAll(".log-entry");
    expect(entries.map((e) => text(e.querySelector("p")))).toEqual(log2026.slice(0, 3).map((e) => e.text));
    expect(text(entries[0].querySelector("time"))).toBe("22 Dec 2026");
    expect(entries[0].querySelector("time").getAttribute("datetime")).toBe("2026-12-22");
    expect(section("log-h").querySelector('a[href="/log/"]')).not.toBeNull();
  });

  it("lists the two research instruments", () => {
    const items = section("instruments-h").querySelectorAll(".work-card");
    expect(items.map((i) => [text(i.querySelector("h3")), text(i.querySelector(".work-card__meta"))])).toEqual([
      ["RAG Pipeline Inspector", "TypeScript · MIT · 0.1.0"],
      ["llmtap", "Go · release pending"],
    ]);
  });

  it("lists what else was built, in the design's order", () => {
    const rows = section("also-h").querySelectorAll(".also-row");
    expect(rows.map((r) => text(r.querySelector(".also-row__name")))).toEqual([
      "claude-query", "blaze", "CarbonStamp", "n8n, Anthropic node", "Hono middleware",
    ]);
    expect(rows.map((r) => text(r.querySelector(".also-row__summary")))).toEqual([
      "Plain-English queries over PostgreSQL, CSV, JSON, Notion and Airtable. A SQL parser rejects anything that is not a single SELECT.",
      "A concurrent HTTP load tester reporting p50, p95 and p99 latency, verified under the race detector.",
      "A browser extension estimating per-page carbon emissions entirely client-side.",
      "Proposed a fix for a regression affecting adaptive thinking (pull request #29270, not merged).",
      "Proposed Stripe webhook signature verification for edge runtimes via Web Crypto (pull request #1888, not merged).",
    ]);
    expect(rows.map((r) => text(r.querySelector(".also-row__meta")))).toEqual([
      "TypeScript · npm", "Go", "TypeScript", "Pull request", "Pull request",
    ]);
    expect(text(section("also-h"))).toContain(
      "One idea runs through all of it: the model's instruction is a soft control, and a parser, a type or a gate is the real one.",
    );
  });

  it("ends with the contact strip", () => {
    const strip = doc.querySelector(".contact-strip");
    expect(text(strip)).toContain("Open to collaboration, review and speaking.");
    expect(strip.querySelector("a").getAttribute("href")).toBe("mailto:oluwasolasamuel@outlook.com");
    expect(strip.querySelectorAll("a").map((a) => text(a))).toEqual([
      "oluwasolasamuel@outlook.com", "github.com/solasamuel", "LinkedIn",
    ]);
  });

  it("has no current item in the main navigation", () => {
    expect(doc.querySelectorAll('nav[aria-label="Main"] [aria-current]')).toHaveLength(0);
  });
});
