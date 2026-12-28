import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3410);
/** Its own database: tests never touch the demo store or the evaluation. */
const DATABASE_URL =
  process.env.E2E_DATABASE_URL ?? "postgres://leafy:leafy@localhost:5455/leafy_e2e";
const env = {
  DATABASE_URL,
  SITE_URL: `http://localhost:${PORT}`,
  STORE_MODE: "demo",
  STORE_WHATSAPP_NUMBER: "",
  LLM_PROVIDER: "none",
  EMBEDDING_BASE_URL: "",
  ADMIN_PASSWORD: "",
};

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  // The first request of each page loads its code.
  expect: { timeout: 15_000 },
  workers: 4,
  reporter: "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  webServer: {
    command: `node --import tsx scripts/db.ts create migrate seed demo-reset && node node_modules/next/dist/bin/next start -p ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    env,
    reuseExistingServer: false,
    timeout: 90_000,
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    { name: "phone", use: { ...devices["Pixel 7"] }, testMatch: /(journey|pages)\.spec\.ts/ },
  ],
});
