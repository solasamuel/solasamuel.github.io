// In YAML, " #" starts a comment, so an unquoted value such as
// "issue #28635" is silently cut short. Content never uses trailing
// comments, so any plain value followed by " #" is a mistake: quote it.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const DATA = "src/_data";
const yamlFiles = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? yamlFiles(join(dir, e.name)) : /\.ya?ml$/.test(e.name) ? [join(dir, e.name)] : [],
  );
const CUT = /^\s*-?\s*[A-Za-z_]+:\s+[^"'>|#\s][^#]*\s#/;

describe.each(yamlFiles(DATA))("%s", (file) => {
  it("has no unquoted value cut short by a # comment", () => {
    const bad = readFileSync(file, "utf8")
      .split("\n")
      .map((line, i) => [i + 1, line])
      .filter(([, line]) => CUT.test(line));
    expect(bad).toEqual([]);
  });
});
