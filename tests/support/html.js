import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "node-html-parser";
import { listFiles } from "../build/paths.js";

/** Parsed HTML of one built page, by URL path such as "/" or "/about/". */
export function page(dir, url) {
  const file = url.endsWith("/") ? join(dir, url, "index.html") : join(dir, url);
  return parse(readFileSync(file, "utf8"));
}

/** Every built file with the given extensions, as [relative path, contents]. */
export function filesWith(dir, exts) {
  return listFiles(dir)
    .filter((f) => exts.some((e) => f.endsWith(e)))
    .map((f) => [f, readFileSync(join(dir, f), "utf8")]);
}

/** Collapses whitespace so text can be compared with the design. */
export const text = (node) => node.textContent.replace(/\s+/g, " ").trim();
