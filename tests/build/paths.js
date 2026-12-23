import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

export const BUILDS = {
  development: ".cache/test/development",
  production: ".cache/test/production",
};

/** Every file in a build folder, as paths relative to that folder. */
export function listFiles(dir) {
  const out = [];
  const walk = (d) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else out.push(relative(dir, p));
    }
  };
  walk(dir);
  return out.sort();
}

// Pages with the search field: the Writing pages, once anything is published
// (the development build has the draft post; production has no posts yet).
const WRITING_PAGES = ["writing/index.html", "writing/instruments/index.html", "writing/private-ai/index.html", "writing/security/index.html"];
export const SEARCH_PAGES = { development: WRITING_PAGES, production: [] };
