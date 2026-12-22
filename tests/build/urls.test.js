import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BUILDS } from "./paths.js";
import { PENDING, REQUIRED_URLS } from "./pending.js";

export const fileFor = (dir, url) => join(dir, url.endsWith("/") ? `${url}index.html` : url);

describe.each(Object.entries(BUILDS))("%s build", (_mode, dir) => {
  it.each(REQUIRED_URLS.filter((u) => !PENDING.has(u)))("has %s", (url) => {
    expect(existsSync(fileFor(dir, url))).toBe(true);
  });

  it.each([...PENDING])("does not yet have %s (remove it from PENDING once built)", (url) => {
    expect(existsSync(fileFor(dir, url))).toBe(false);
  });
});
