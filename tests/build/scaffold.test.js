import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BUILDS, listFiles } from "./paths.js";

describe.each(Object.entries(BUILDS))("%s build", (_mode, dir) => {
  it("writes a home page", () => {
    expect(existsSync(join(dir, "index.html"))).toBe(true);
  });

  it("does not publish the design reference or repository files", () => {
    const leaked = listFiles(dir).filter((f) =>
      /^(design|node_modules|tests|scripts|lib|\.github)\//.test(f) ||
      /^(README|PLACEHOLDERS|DEPLOY|CONTENT)\.md$|^LICENSE$|^package(-lock)?\.json$/.test(f),
    );
    expect(leaked).toEqual([]);
  });
});
