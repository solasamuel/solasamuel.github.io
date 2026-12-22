import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "../../lib/contrast.js";
import { tokenBlocks } from "../support/css.js";

// The values on the style sheet board, which the stylesheet must match.
const LIGHT = {
  "--bg": "#F6F8F9", "--panel": "#FFFFFF", "--ink": "#0F1A20", "--muted": "#3A4A52",
  "--line": "#B8C4CA", "--accent": "#0B5563", "--soft": "#EEF2F4",
  "--code": "#0F1A20", "--codeink": "#F6F8F9",
};
const DARK = {
  "--bg": "#0E1519", "--panel": "#162027", "--ink": "#E8EEF1", "--muted": "#A9B8C0",
  "--line": "#33434C", "--accent": "#7FD1DE", "--soft": "#1B2830",
  "--code": "#070B0D", "--codeink": "#E8EEF1",
};

// Every pairing of a text colour with a surface it is drawn on.
const TEXT_PAIRS = [
  ...["--ink", "--muted", "--accent"].flatMap((fg) =>
    ["--bg", "--panel", "--soft"].map((bg) => [fg, bg]),
  ),
  ["--bg", "--ink"], // table heads, theme button, code language bar
  ["--codeink", "--code"], // code blocks
];

const css = readFileSync("src/assets/css/site.css", "utf8");
const blocks = tokenBlocks(css);
const pick = (sel) => {
  const found = Object.keys(blocks).find((k) => k === sel);
  return found ? blocks[found] : undefined;
};
const upper = (o) => Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [k, v.toUpperCase()]));

describe("contrastRatio", () => {
  it("matches known WCAG values", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio("#FFFFFF", "#FFFFFF")).toBeCloseTo(1, 5);
    expect(contrastRatio("#0F1A20", "#F6F8F9")).toBeCloseTo(16.58, 2);
  });
});

describe("colour tokens in site.css", () => {
  it("declares the light values on :root and under [data-theme=light]", () => {
    expect(upper(pick(":root"))).toMatchObject(LIGHT);
    expect(upper(pick('[data-theme="light"]'))).toMatchObject(LIGHT);
  });

  it("declares the dark values under prefers-color-scheme: dark and [data-theme=dark]", () => {
    const media = Object.keys(blocks).find((k) => k.startsWith("@media (prefers-color-scheme: dark)"));
    expect(media).toBeDefined();
    expect(upper(blocks[media])).toMatchObject(DARK);
    expect(upper(pick('[data-theme="dark"]'))).toMatchObject(DARK);
  });

  describe.each([["light", LIGHT], ["dark", DARK]])("%s theme", (_name, tokens) => {
    it.each(TEXT_PAIRS)("%s on %s is at least 7:1", (fg, bg) => {
      expect(contrastRatio(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(7);
    });
  });
});
