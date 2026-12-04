import { afterEach, describe, expect, it, vi } from "vitest";
import { getSafeReturnUrl } from "@/lib/security/urlUtils";

describe("getSafeReturnUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ["/profile", "/profile"],
    ["/shop/orders?page=2", "/shop/orders?page=2"],
    ["/shop?x=1#top", "/shop?x=1#top"],
    ["/pt/management", "/pt/management"],
    ["  /profile  ", "/profile"],
    ["/a/../b", "/b"],
  ])("accepts the relative path %j", (raw, expected) => {
    expect(getSafeReturnUrl(raw)).toBe(expected);
  });

  it.each([
    "//attacker.com",
    "//attacker.com/profile",
    "/\\attacker.com",
    "/\t/attacker.com",
    "https://malicious.org",
    "http://localhost:3000/profile",
    "javascript:alert(1)",
    "profile",
    "/a\r\nSet-Cookie: x=1",
    "/a\nb",
  ])("rejects %j", (raw) => {
    expect(getSafeReturnUrl(raw)).toBe("/?login=true");
  });

  it.each([null, undefined, "", "   "])("falls back for %j", (raw) => {
    expect(getSafeReturnUrl(raw)).toBe("/?login=true");
  });

  it("uses a custom fallback", () => {
    expect(getSafeReturnUrl("//attacker.com", "/home")).toBe("/home");
    expect(getSafeReturnUrl(null, "/home")).toBe("/home");
    expect(getSafeReturnUrl("/profile", "/home")).toBe("/profile");
  });

  it("resolves against NEXT_PUBLIC_BASE_URL", () => {
    vi.stubEnv("NEXT_PUBLIC_BASE_URL", "https://neiist.tecnico.ulisboa.pt");
    expect(getSafeReturnUrl("/shop?x=1")).toBe("/shop?x=1");
    expect(getSafeReturnUrl("//attacker.com")).toBe("/?login=true");
  });
});
