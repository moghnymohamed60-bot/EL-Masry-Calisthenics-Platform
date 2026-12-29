import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { BASE_URL } from "./settings";

export default defineConfig({
  testDir: __dirname,
  outputDir: path.join(__dirname, "../test-results"),
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: { baseURL: BASE_URL, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    // The workflows open their own phone where it matters.
    { name: "mobile", use: { ...devices["Pixel 7"] }, testIgnore: "workflows.spec.ts" },
  ],
  webServer: {
    command: "npx tsx start-server.ts",
    cwd: __dirname,
    url: `${BASE_URL}/api/health`,
    reuseExistingServer: false,
    timeout: 60_000,
    gracefulShutdown: { signal: "SIGTERM", timeout: 5_000 },
  },
});
