import { statSync } from "node:fs";
import { extname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { BUILDS, listFiles } from "./paths.js";

// Size limits for what the site ships. GitHub Pages allows 1 GB; these stay
// far inside it, so a large file added by mistake is caught at once. Today
// the site is under 400 KB, the largest page about 11 KB and the stylesheet
// about 32 KB.
const KB = 1024;
const BUDGET = {
  site: 5 * 1024 * KB,
  file: 500 * KB,
  page: 60 * KB,
  stylesheet: 40 * KB,
  fonts: 120 * KB,
};
// No hosted video, audio or large downloads.
const BANNED = /\.(mp4|m4v|webm|mov|avi|mkv|mp3|m4a|wav|ogg|flac|zip|tar|gz|tgz|bz2|xz|7z|rar|iso|dmg|exe|msi)$/i;

describe.each(Object.entries(BUILDS))("%s build", (_mode, dir) => {
  const files = listFiles(dir).map((f) => [f, statSync(join(dir, f)).size]);
  const sum = (list) => list.reduce((n, [, size]) => n + size, 0);

  it(`stays under ${BUDGET.site / KB / 1024} MB in all, far inside GitHub's 1 GB`, () => {
    expect(sum(files)).toBeLessThan(BUDGET.site);
  });

  it(`has no file over ${BUDGET.file / KB} KB`, () => {
    expect(files.filter(([, size]) => size > BUDGET.file)).toEqual([]);
  });

  it("hosts no video, audio or archive downloads", () => {
    expect(files.map(([f]) => f).filter((f) => BANNED.test(f))).toEqual([]);
  });

  it(`keeps each page under ${BUDGET.page / KB} KB of HTML`, () => {
    expect(files.filter(([f, size]) => extname(f) === ".html" && size > BUDGET.page)).toEqual([]);
  });

  it(`keeps the stylesheet under ${BUDGET.stylesheet / KB} KB`, () => {
    const css = files.filter(([f]) => extname(f) === ".css");
    expect(css).toHaveLength(1);
    expect(css[0][1]).toBeLessThan(BUDGET.stylesheet);
  });

  it(`keeps the four fonts under ${BUDGET.fonts / KB} KB together`, () => {
    expect(sum(files.filter(([f]) => extname(f) === ".woff2"))).toBeLessThan(BUDGET.fonts);
  });
});
