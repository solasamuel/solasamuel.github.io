// Fails a production build if any published HTML or XML file still holds a
// placeholder. Usage: node scripts/prod-guard.js <output folder>
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { findPlaceholders } from "../lib/prod-guard.js";

const root = process.argv[2] ?? "_site";
const problems = [];

const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.(html|xml)$/.test(name)) {
      for (const hit of findPlaceholders(readFileSync(path, "utf8"))) {
        problems.push(`${relative(root, path)}: ${hit}`);
      }
    }
  }
};
walk(root);

if (problems.length) {
  console.error(`Production guard: ${problems.length} placeholder(s) found\n` + problems.join("\n"));
  process.exit(1);
}
console.log("Production guard: no placeholders found");
