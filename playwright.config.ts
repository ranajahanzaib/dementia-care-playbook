import { defineConfig, devices } from "@playwright/test";
import { randomBytes } from "node:crypto";
export default defineConfig({
  testDir: "./e2e",
  use: { baseURL: "http://localhost:3218", trace: "retain-on-failure" },
  webServer: {
    command: "pnpm start --port 3218",
    url: "http://localhost:3218",
    reuseExistingServer: !process.env.CI,
    env: {
      BETTER_AUTH_URL: "http://localhost:3218",
      BETTER_AUTH_SECRET:
        process.env.BETTER_AUTH_SECRET || randomBytes(32).toString("hex"),
    },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["iPhone 13"] } },
  ],
});
