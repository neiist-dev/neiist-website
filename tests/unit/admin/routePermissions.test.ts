// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "@/proxy";
import { createSessionToken } from "../../fixtures/auth";
import { TEST_PERSONAS } from "../../fixtures/testPersonas";

const BASE_URL = "http://localhost:3000";

const visit = (path: string, headers: Record<string, string> = {}) =>
  proxy(new NextRequest(`${BASE_URL}${path}`, { headers }));

const asStudent = { cookie: `session=${createSessionToken(TEST_PERSONAS.student)}` };

const loginRedirectFor = (returnUrl: string) =>
  `${BASE_URL}/api/auth/login?returnUrl=${encodeURIComponent(returnUrl)}`;

describe("proxy login gate", () => {
  it.each([
    "/pt/profile",
    "/pt/my-orders",
    "/pt/my-tickets",
    "/pt/shop/checkout",
    "/pt/shop/pos",
    "/pt/shop/manage",
    "/pt/voting",
    "/pt/orders",
    "/pt/management",
    "/pt/activities/manage",
    "/pt/dinner",
    "/en/management",
  ])("sends anonymous visitors on %s to login", async (path) => {
    const response = await visit(path);

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(loginRedirectFor(path));
  });

  it("guards nested pages and keeps the query string", async () => {
    const response = await visit("/pt/orders/archive?year=2024");

    expect(response.headers.get("location")).toBe(loginRedirectFor("/pt/orders/archive?year=2024"));
  });

  it("adds the locale to the return URL when the path has none", async () => {
    const response = await visit("/management");

    expect(response.headers.get("location")).toBe(loginRedirectFor("/pt/management"));
  });

  it("answers prefetches with no content instead of a redirect", async () => {
    const response = await visit("/pt/management", { "next-router-prefetch": "1" });

    expect(response.status).toBe(204);
  });

  it.each(["/pt", "/pt/about-us", "/pt/shop", "/pt/shop/some-product", "/pt/activities"])(
    "lets anonymous visitors through to %s",
    async (path) => {
      const response = await visit(path);

      expect(response.headers.get("x-middleware-next")).toBe("1");
      expect(response.headers.get("location")).toBeNull();
    }
  );

  it("does not treat a route sharing a prefix as protected", async () => {
    const response = await visit("/pt/profiles");

    expect(response.headers.get("location")).toBeNull();
  });

  it.each(["/pt/profile", "/pt/voting", "/pt/management", "/pt/orders"])(
    "lets any signed-in user through to %s, leaving roles to the page",
    async (path) => {
      const response = await visit(path, asStudent);

      expect(response.headers.get("x-middleware-next")).toBe("1");
    }
  );

  it("treats a session signed with another secret as anonymous", async () => {
    const forged = createSessionToken(TEST_PERSONAS.admin, "not-the-real-secret");
    const response = await visit("/pt/management", { cookie: `session=${forged}` });

    expect(response.headers.get("location")).toBe(loginRedirectFor("/pt/management"));
  });
});
