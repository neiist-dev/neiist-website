// @vitest-environment node
import { NextResponse } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

async function headersFor(nodeEnv: "production" | "development") {
  vi.stubEnv("NODE_ENV", nodeEnv);
  vi.resetModules();
  const { addSecurityHeaders } = await import("@/lib/security/securityHeaders");
  const { CSP } = await import("@/lib/security/cspUtils");

  const response = NextResponse.next();
  addSecurityHeaders(response);
  return { headers: response.headers, CSP };
}

describe("addSecurityHeaders", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("sets the static security headers", async () => {
    const { headers } = await headersFor("production");

    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("X-Frame-Options")).toBe("DENY");
    expect(headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(headers.get("Cross-Origin-Opener-Policy")).toBe("same-origin-allow-popups");
    expect(headers.get("Permissions-Policy")).toBe("camera=(self), microphone=(), geolocation=()");
    expect(headers.get("Link")).toBe(`</sitemap.xml>; rel="sitemap"`);
  });

  it("applies the content security policy", async () => {
    const { headers, CSP } = await headersFor("production");

    expect(headers.get("Content-Security-Policy")).toBe(CSP);
    expect(CSP).toContain("frame-ancestors 'none'");
    expect(CSP).toContain("upgrade-insecure-requests");
    expect(CSP).not.toContain("'unsafe-eval'");
  });

  it("enforces HSTS outside development", async () => {
    const { headers } = await headersFor("production");

    expect(headers.get("Strict-Transport-Security")).toBe(
      "max-age=31536000; includeSubDomains; preload"
    );
  });

  it("relaxes HSTS and the CSP in development", async () => {
    const { headers, CSP } = await headersFor("development");

    expect(headers.get("Strict-Transport-Security")).toBeNull();
    expect(CSP).toContain("'unsafe-eval'");
    expect(CSP).not.toContain("upgrade-insecure-requests");
  });
});
