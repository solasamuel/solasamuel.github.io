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
