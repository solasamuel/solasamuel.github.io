// Builds the site twice before the build tests run: once as a normal
// (development) build and once as a production build. Each goes to its own
// folder under .cache/test so the tests never read a stale _site.
import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { BUILDS } from "./paths.js";

export default function setup() {
  for (const [mode, dir] of Object.entries(BUILDS)) {
    rmSync(dir, { recursive: true, force: true });
    execFileSync("npx", ["@11ty/eleventy", `--output=${dir}`, "--quiet"], {
      env: { ...process.env, ELEVENTY_ENV: mode },
      stdio: "inherit",
    });
  }
}
