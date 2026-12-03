import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { TEST_APP_DATABASE_URL, TEST_JWT_SECRET, TEST_REDIS_URL } from "./tests/setup/testEnv.ts";

const fromRoot = (relativePath: string) => path.resolve(import.meta.dirname, relativePath);

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fromRoot("./src"),
      "@neiist/ui": fromRoot("./packages/ui/src"),
    },
  },
  test: {
    globals: true,
    testTimeout: 10000,
    hookTimeout: 10000,
    env: {
      DATABASE_URL: TEST_APP_DATABASE_URL,
      REDIS_URL: TEST_REDIS_URL,
      JWT_SECRET: TEST_JWT_SECRET,
      NEXT_PUBLIC_BASE_URL: "http://localhost:3000",
      FENIX_CLIENT_ID: "test-fenix-client",
      FENIX_CLIENT_SECRET: "test-fenix-secret",
      FENIX_REDIRECT_URI: "http://localhost:3000/api/auth/callback",
      IFTHENPAY_MBWAY_KEY: "TST-000000",
      SUMUP_API_KEY: "test-sumup-key",
      SUMUP_MERCHANT_CODE: "TESTMERCHANT",
      SUMUP_AFFILIATE_KEY: "test-affiliate-key",
      NOTION_API_KEY: "test-notion-key",
      DATABASE_ID: "test-notion-database",
      VERIFICATION_TOKEN: "test-notion-verification-token",
      GOOGLE_SERVICE_ACCOUNT_KEY: "",
      M365_TENANT_ID: "",
      M365_CLIENT_ID: "",
      M365_CLIENT_SECRET: "",
      AOC_VIEW_KEY: "",
      AOC_JOIN_CODE: "",
    },
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "happy-dom",
          include: ["tests/unit/**/*.test.{ts,tsx}"],
          setupFiles: ["tests/setup/sharedSetup.ts", "tests/setup/unitSetup.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          environment: "node",
          include: ["tests/integration/**/*.test.ts"],
          setupFiles: ["tests/setup/sharedSetup.ts", "tests/setup/integrationSetup.ts"],
          fileParallelism: false,
        },
      },
    ],
  },
});
