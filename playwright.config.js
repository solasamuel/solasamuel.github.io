import { defineConfig, devices } from "@playwright/test";

const PORT = 8181;

// Visual snapshots are compared only on Linux, where the baselines were made
// (CI, and the Playwright container used by npm run test:visual).
const visual = process.platform === "linux";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
  },
  expect: {
    toHaveScreenshot: { maxDiffPixelRatio: 0.001, animations: "disabled" },
  },
  snapshotPathTemplate: "tests/e2e/__screenshots__/{arg}{ext}",
  projects: [
    {
      name: "chromium",
      testIgnore: /visual\.spec\.js/,
      use: { ...devices["Desktop Chrome"] },
    },
    ...(visual
      ? [{ name: "visual", testMatch: /visual\.spec\.js/, use: { ...devices["Desktop Chrome"] } }]
      : []),
  ],
  // Serves the already-built _site; run `npm run build` first (npm run check does).
  webServer: {
    command: `node scripts/serve.js _site ${PORT}`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
  },
});
