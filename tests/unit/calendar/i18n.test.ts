// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { defaultLocale, isValidLocale, locales, resolveLocaleRoute } from "@/i18n/i18n-config";

const BASE = "http://localhost:3000";
const request = (path: string, cookie?: string) =>
  new NextRequest(`${BASE}${path}`, cookie ? { headers: { cookie } } : undefined);

describe("isValidLocale", () => {
  it.each(["pt", "en"])("accepts %s", (locale) => {
    expect(isValidLocale(locale)).toBe(true);
  });

  it.each(["PT", "fr", "", "activities", null, undefined])("rejects %j", (locale) => {
    expect(isValidLocale(locale)).toBe(false);
  });

  it("defaults to pt", () => {
    expect(locales).toEqual(["pt", "en"]);
    expect(defaultLocale).toBe("pt");
  });
});

describe("resolveLocaleRoute", () => {
  it.each([
    ["/pt/activities", "pt", "/activities"],
    ["/en/shop/orders", "en", "/shop/orders"],
    ["/pt", "pt", "/"],
    ["/en/", "en", "/"],
  ])("resolves %s", (path, locale, routePath) => {
    const result = resolveLocaleRoute(request(path));
    expect(result).toEqual({ locale, routePath });
  });

  it.each([
    ["/activities", "/pt/activities"],
    ["/", "/pt"],
    ["/shop?page=2", "/pt/shop?page=2"],
    ["/fr/activities", "/pt/fr/activities"],
  ])("redirects %s to %s", (path, target) => {
    const result = resolveLocaleRoute(request(path));

    expect(result.locale).toBe("pt");
    expect(result.routePath).toBe(path.split("?")[0]);
    expect(result.redirectResponse?.status).toBe(307);
    expect(result.redirectResponse?.headers.get("location")).toBe(`${BASE}${target}`);
  });

  it("redirects to the locale saved in the cookie", () => {
    const result = resolveLocaleRoute(request("/activities", "locale=en"));
    expect(result.locale).toBe("en");
    expect(result.redirectResponse?.headers.get("location")).toBe(`${BASE}/en/activities`);
  });

  it("ignores an invalid cookie locale", () => {
    const result = resolveLocaleRoute(request("/activities", "locale=fr"));
    expect(result.redirectResponse?.headers.get("location")).toBe(`${BASE}/pt/activities`);
  });
});
