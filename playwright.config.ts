import { defineConfig, devices } from "@playwright/test";
import { TEST_APP_DATABASE_URL, TEST_JWT_SECRET, TEST_REDIS_URL } from "./tests/setup/testEnv";

const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;

const DISABLED_INTEGRATIONS = Object.fromEntries(
  [
    "AOC_JOIN_CODE",
    "AOC_VIEW_KEY",
    "DATABASE_ID",
    "DEV_ISTID",
    "GOOGLE_SERVICE_ACCOUNT_KEY",
    "IFTHENPAY_MBWAY_KEY",
    "M365_CLIENT_ID",
    "M365_CLIENT_SECRET",
    "M365_SENDER_EMAIL",
    "M365_SHAREPOINT_DRIVE_ID",
    "M365_TENANT_ID",
    "NOTION_API_KEY",
    "SUMUP_AFFILIATE_KEY",
    "SUMUP_API_KEY",
    "SUMUP_APP_ID",
    "SUMUP_MERCHANT_CODE",
    "SUMUP_PAY_TO_EMAIL",
    "VERIFICATION_TOKEN",
  ].map((name) => [name, ""])
);

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [["html"], ["github"]] : [["html"]],
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "Desktop Chrome", use: { ...devices["Desktop Chrome"] } },
    { name: "Mobile Chrome", use: { ...devices["Pixel 7"] } },
    { name: "Mobile Safari", use: { ...devices["iPhone 14"] } },
  ],
  webServer: {
    command: `pnpm build && pnpm start -p ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 300000,
    env: {
      ...DISABLED_INTEGRATIONS,
      DATABASE_URL: TEST_APP_DATABASE_URL,
      REDIS_URL: TEST_REDIS_URL,
      JWT_SECRET: TEST_JWT_SECRET,
      NEXT_PUBLIC_BASE_URL: BASE_URL,
      FENIX_CLIENT_ID: "test-fenix-client",
      FENIX_CLIENT_SECRET: "test-fenix-secret",
      FENIX_REDIRECT_URI: `${BASE_URL}/api/auth/callback`,
    },
  },
});
