import { test as base, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { createSessionToken } from "../../fixtures/auth";
import { TEST_PERSONAS, type TestPersonaName } from "../../fixtures/testPersonas";

interface RolePages {
  adminPage: Page;
  coordinatorPage: Page;
  collaboratorPage: Page;
  studentPage: Page;
}

async function keepLocalhostOnHttp(context: BrowserContext, browserName: string) {
  if (browserName !== "webkit") return;
  await context.route("http://localhost:*/**", async (route) => {
    const request = route.request();
    if (request.resourceType() !== "document" || request.method() !== "GET")
      return route.fallback();

    const response = await route.fetch({ maxRedirects: 0 });
    if (response.status() >= 300 && response.status() < 400) return route.fallback();

    const headers = response.headers();
    const csp = headers["content-security-policy"];
    if (csp) headers["content-security-policy"] = csp.replace(/;?\s*upgrade-insecure-requests/, "");
    await route.fulfill({ response, headers });
  });
}

function loggedInPage(persona: TestPersonaName) {
  return async (
    {
      browser,
      browserName,
      baseURL,
    }: { browser: Browser; browserName: string; baseURL: string | undefined },
    provide: (_page: Page) => Promise<void>
  ) => {
    const context = await browser.newContext();
    await keepLocalhostOnHttp(context, browserName);
    await context.addCookies([
      {
        name: "session",
        value: createSessionToken(TEST_PERSONAS[persona]),
        url: baseURL,
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    await provide(await context.newPage());
    await context.close();
  };
}

export const test = base.extend<RolePages>({
  context: async ({ context, browserName }, provide) => {
    await keepLocalhostOnHttp(context, browserName);
    await provide(context);
  },
  adminPage: loggedInPage("admin"),
  coordinatorPage: loggedInPage("coordinator"),
  collaboratorPage: loggedInPage("collaborator"),
  studentPage: loggedInPage("student"),
});

export { expect } from "@playwright/test";
