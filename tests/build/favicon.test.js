import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "node-html-parser";
import { filesWith } from "../support/html.js";
import { BUILDS } from "./paths.js";

// The site icon, drawn by npm run favicon from the wordmark ("s/" in the
// mono face, the slash in the accent colour): /favicon.ico holds 16 and 32
// pixel PNGs, and /apple-touch-icon.png is 180 pixels. Both sit at the root,
// where browsers and phones look for them even without a link.

/** Width and height from PNG bytes. */
function pngSize(b) {
  expect(b.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

/** The images inside an ICO file, as [width, height, PNG bytes]. */
function icoImages(b) {
  expect(b.readUInt16LE(0)).toBe(0);
  expect(b.readUInt16LE(2)).toBe(1);
  return Array.from({ length: b.readUInt16LE(4) }, (_, i) => {
    const entry = 6 + i * 16;
    const size = b.readUInt32LE(entry + 8);
    const offset = b.readUInt32LE(entry + 12);
    return [b[entry] || 256, b[entry + 1] || 256, b.subarray(offset, offset + size)];
  });
}

describe.each(Object.entries(BUILDS))("%s build", (_mode, dir) => {
  it("ships /favicon.ico with 16 and 32 pixel PNGs, under 10 KB", () => {
    const file = join(dir, "favicon.ico");
    const images = icoImages(readFileSync(file));
    expect(images.map(([w, h]) => [w, h])).toEqual([[16, 16], [32, 32]]);
    for (const [w, h, png] of images) expect(pngSize(png)).toEqual([w, h]);
    expect(statSync(file).size).toBeLessThan(10 * 1024);
  });

  it("ships /apple-touch-icon.png at 180 pixels, under 20 KB", () => {
    const file = join(dir, "apple-touch-icon.png");
    expect(pngSize(readFileSync(file))).toEqual([180, 180]);
    expect(statSync(file).size).toBeLessThan(20 * 1024);
  });

  const pages = filesWith(dir, [".html"]).map(([f, src]) => [f, parse(src)]);

  it.each(pages)("%s links both icons from its head", (_file, doc) => {
    const head = doc.querySelector("head");
    const icon = head.querySelectorAll('link[rel="icon"]');
    expect(icon.map((l) => [l.getAttribute("href"), l.getAttribute("sizes")])).toEqual([["/favicon.ico", "16x16 32x32"]]);
    const touch = head.querySelectorAll('link[rel="apple-touch-icon"]');
    expect(touch.map((l) => l.getAttribute("href"))).toEqual(["/apple-touch-icon.png"]);
  });
});
