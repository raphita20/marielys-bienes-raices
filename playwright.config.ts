import { defineConfig, devices } from "@playwright/test";

// Set PLAYWRIGHT_BASE_URL to verify an actual deployment, not just local code.
const deployedUrl = process.env.PLAYWRIGHT_BASE_URL;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  workers: 2,
  reporter: "list",
  use: {
    baseURL: deployedUrl || "http://127.0.0.1:3100",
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
  webServer: deployedUrl
    ? undefined
    : {
        command: "npm run start -- --hostname 127.0.0.1 --port 3100",
        url: "http://127.0.0.1:3100",
        reuseExistingServer: false,
        timeout: 60_000,
      },
});
