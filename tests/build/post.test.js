import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readingMinutes } from "../../lib/reading-time.js";
import { filesWith, page, text } from "../support/html.js";
import { BUILDS } from "./paths.js";

const SLUG = "integrated-gpu-prompt-speed";
const URL = `/writing/${SLUG}/`;
const TITLE = "A 2016 integrated GPU reads prompts six times faster than its CPU";

describe("draft benchmark post", () => {
  it("is built for preview in a development build", () => {
    expect(existsSync(join(BUILDS.development, URL, "index.html"))).toBe(true);
  });

  it("is absent from a production build, and nothing there links to it", () => {
    expect(existsSync(join(BUILDS.production, URL))).toBe(false);
    const mentions = filesWith(BUILDS.production, [".html", ".xml"])
      .filter(([, body]) => body.includes(SLUG) || body.includes(TITLE))
      .map(([f]) => f);
    expect(mentions).toEqual([]);
  });
});

describe("post page, development build", () => {
  const doc = page(BUILDS.development, URL);
  const main = doc.querySelector("main");
  const rail = doc.querySelector('aside[aria-label="About this post"]');
  const region = (label) => main.querySelector(`section[aria-label="${label}"]`);

  it("marks Writing as the current section", () => {
    const current = doc.querySelectorAll('nav[aria-label="Main"] [aria-current]');
    expect(current.map((a) => [text(a), a.getAttribute("aria-current")])).toEqual([["Writing", "true"]]);
  });

  it("has the title, standfirst and byline from the design", () => {
    expect(text(main.querySelector("h1"))).toBe(TITLE);
    expect(text(main.querySelector(".lead"))).toBe(
      "On a nine-year-old laptop, moving llama.cpp's prompt processing from the CPU to the built-in Radeon graphics through Vulkan took it from about 6.5 to about 40 tokens a second. Generation barely moved. Here is why, and how to check it on your own machine.",
    );
    expect(text(main.querySelector(".post__byline"))).toBe("Sola Samuel, independent research");
  });

  it("shows pillar, format, dates and a computed reading time in the rail", () => {
    const item = (label) =>
      rail.querySelectorAll(".rail__item").find((i) => text(i.querySelector(".rail__label")) === label);
    expect(item("Pillar").querySelector("a").getAttribute("href")).toBe("/writing/private-ai/");
    expect(text(item("Pillar").querySelector("a"))).toBe("Private AI under real constraints");
    expect(text(item("Format").querySelector(".chip"))).toBe("benchmark");
    expect(text(item("Published").querySelector("time"))).toBe("9 Jan 2027");
    expect(text(item("Last updated").querySelector("time"))).toBe("9 Jan 2027");
    const minutes = readingMinutes(main.querySelector(".prose").innerHTML);
    expect(text(item("Reading time"))).toBe(`Reading time ${minutes} min`);
  });

  it("lists the post's sections in the rail, each pointing at a real heading", () => {
    const links = rail.querySelectorAll('nav[aria-label="On this page"] a');
    expect(links.map((a) => [text(a), a.getAttribute("href")])).toEqual([
      ["Two limits, not one", "#two-limits-not-one"],
      ["The measurement", "#the-measurement"],
      ["Check it on your machine", "#check-it-on-your-machine"],
      ["References", "#references"],
    ]);
    for (const a of links) expect(main.querySelector(a.getAttribute("href"))).not.toBeNull();
  });

  it("states what the result shows and does not show", () => {
    const box = region("Scope of this result");
    expect(box.querySelectorAll(".scope__row").map((r) => text(r))).toEqual([
      "✓ Shows Prompt reading is limited by arithmetic, which the graphics chip has more of.",
      "✕ Does not show Anything about other hardware, other models, or stability over long runs.",
    ]);
  });

  it("keeps the data table and draws the chart from it", () => {
    expect(text(main.querySelector("figure.data-table figcaption"))).toBe(
      "TABLE 1 · AMD FX-9800P with Radeon R7 graphics",
    );
    expect(main.querySelectorAll("figure.data-table tbody tr")).toHaveLength(2);
    expect(main.querySelector("figure.chart-frame svg").getAttribute("aria-label")).toContain(
      "Prompt processing: CPU about 6.5 tokens per second, Vulkan about 40.",
    );
  });

  it("shows the commands in a code block with a language bar", () => {
    const block = main.querySelector(".code-block");
    expect(text(block.querySelector(".code-block__lang"))).toBe("shell");
    expect(block.querySelector("code").textContent).toBe(
      "llama-bench -m model.gguf -t 2,4\nllama-bench -m model.gguf -ngl 99\n",
    );
  });

  it("puts limitations before references, then the cite block and corrections", () => {
    const order = [...main.querySelectorAll("section[aria-label], section[aria-labelledby]")].map(
      (s) => s.getAttribute("aria-label") ?? s.getAttribute("aria-labelledby"),
    );
    expect(order).toEqual(["Scope of this result", "Limitations", "references", "Cite this", "Corrections"]);
    expect(text(region("Limitations"))).toBe(
      "! Limitations One machine, one model, one quantisation. The figures are approximate and come from short benchmark runs. Nothing here tests whether the graphics driver stays stable over hours of use.",
    );
  });

  it("lists the references, with the unknown link left as unlinked text", () => {
    const items = main.querySelectorAll('section[aria-labelledby="references"] li');
    expect(items.map((li) => text(li))).toEqual([
      "llama.cpp, github.com/ggml-org/llama.cpp.",
      "Hardware note for the test machine, [link to be supplied].",
    ]);
    expect(items[0].querySelector("a").getAttribute("href")).toBe("https://github.com/ggml-org/llama.cpp");
    expect(items[1].querySelectorAll("a")).toHaveLength(0);
  });

  it("has a cite block with the DOI and an empty corrections note", () => {
    expect(text(region("Cite this").querySelector("p"))).toBe(
      `Samuel, S. (2027). ${TITLE}. doi:10.5281/zenodo.[TO BE ISSUED]`,
    );
    const corrections = region("Corrections");
    expect(text(corrections.querySelector("h2"))).toBe("Corrections · 0");
    expect(text(corrections.querySelector("p"))).toBe(
      "None to date. Corrections are added here with the date and what changed. Corrections policy",
    );
    expect(corrections.querySelector("a").getAttribute("href")).toBe("/corrections/");
  });

  it("has no previous or next links while it is the only post", () => {
    expect(main.querySelector('nav[aria-label="More writing"]')).toBeNull();
  });
});
