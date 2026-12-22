import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/unit/**/*.test.js", "tests/build/**/*.test.js"],
    globalSetup: ["tests/build/global-setup.js"],
    testTimeout: 30000,
  },
});
