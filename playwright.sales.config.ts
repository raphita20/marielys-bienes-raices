import { defineConfig, devices } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

export default defineConfig({
  testDir: "./tests-fixtures",
  outputDir: "./test-results/sales-fixtures",
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: "http://127.0.0.1:3101",
    colorScheme: "dark",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "android-chrome",
      use: { ...devices["Pixel 7"], browserName: "chromium" },
    },
    {
      name: "iphone-webkit",
      use: { ...devices["iPhone 13"], browserName: "webkit" },
    },
  ],
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3101",
    url: "http://127.0.0.1:3101",
    reuseExistingServer: false,
    env: {
      MARIELYS_SALES_FIXTURE: "yes",
      NODE_OPTIONS: `--import=${pathToFileURL(resolve("scripts/fixtures/sales-fetch.mjs")).href}`,
    },
  },
});
