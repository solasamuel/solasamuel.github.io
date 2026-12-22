import { describe, expect, it } from "vitest";
import { readingMinutes } from "../../lib/reading-time.js";

const words = (n) => Array.from({ length: n }, () => "word").join(" ");

describe("readingMinutes", () => {
  it("is at least one minute", () => {
    expect(readingMinutes("")).toBe(1);
    expect(readingMinutes("<p>Hello</p>")).toBe(1);
  });

  it("counts 200 words a minute, rounding up", () => {
    expect(readingMinutes(words(200))).toBe(1);
    expect(readingMinutes(words(201))).toBe(2);
    expect(readingMinutes(words(1200))).toBe(6);
  });

  it("ignores markup, and the contents of scripts, styles and SVG", () => {
    const html = `<p>${words(200)}</p><svg><text>${words(500)}</text></svg><style>a{}</style>`;
    expect(readingMinutes(html)).toBe(1);
  });
});
