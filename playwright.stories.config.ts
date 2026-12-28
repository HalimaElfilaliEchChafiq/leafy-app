import { defineConfig, devices } from "@playwright/test";

/** Opens every story of the built workshop and checks it with axe. */
export default defineConfig({
  testDir: "tests/stories",
  outputDir: "test-results/stories",
  fullyParallel: true,
  workers: 4,
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: "http://localhost:3411",
    // Colours are measured on the finished state, not in the middle of a fade.
    contextOptions: { reducedMotion: "reduce" },
  },
  webServer: {
    command: "node tests/stories/serve.mjs",
    url: "http://localhost:3411/index.json",
    reuseExistingServer: false,
  },
});
