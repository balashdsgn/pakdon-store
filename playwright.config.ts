import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45000,
  fullyParallel: true,
  workers: 3,
  use: {
    baseURL: process.env.TEST_URL ?? "http://127.0.0.1:4368",
    headless: true,
    trace: "retain-on-failure",
    ...(process.env.DEMO_BASIC_AUTH && {
      httpCredentials: {
        origin: new URL(process.env.TEST_URL ?? "http://127.0.0.1:4368").origin,
        username: process.env.DEMO_BASIC_AUTH.split(":", 1)[0]!,
        password: process.env.DEMO_BASIC_AUTH.slice(
          process.env.DEMO_BASIC_AUTH.indexOf(":") + 1,
        ),
      },
    }),
  },
  projects: [
    {
      name: "desktop-chrome",
      use: { browserName: "chromium", viewport: { width: 1440, height: 900 } },
    },
    {
      name: "desktop-webkit",
      use: { browserName: "webkit", viewport: { width: 1440, height: 900 } },
    },
    {
      name: "mobile-chrome",
      use: { ...devices["Pixel 7"], browserName: "chromium" },
    },
    {
      name: "mobile-webkit",
      use: { ...devices["iPhone 13"], browserName: "webkit" },
    },
  ],
  webServer: process.env.TEST_URL
    ? undefined
    : {
        env: { TRUST_PROXY: "true" },
        command: "pnpm dev --hostname 127.0.0.1 --port 4368",
        url: "http://127.0.0.1:4368",
        reuseExistingServer: true,
        timeout: 120000,
      },
});
