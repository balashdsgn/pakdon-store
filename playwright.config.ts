import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45000,
  fullyParallel: true,
  workers: 3,
  use: {
    baseURL: process.env.TEST_URL ?? "http://127.0.0.1:4368",
    headless: true,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    {
      name: "mobile",
      use: {
        viewport: { width: 375, height: 812 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: "pnpm dev --hostname 127.0.0.1 --port 4368",
    url: process.env.TEST_URL ?? "http://127.0.0.1:4368",
    reuseExistingServer: true,
    timeout: 120000,
  },
});
