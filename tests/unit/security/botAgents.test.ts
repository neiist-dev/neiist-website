// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import {
  BOT_USER_AGENTS,
  getClientIdentifier,
  getClientIp,
  isBot,
  normalizeIp,
} from "@/lib/security/botAgents";

const requestWith = (headers: Record<string, string> = {}) =>
  new NextRequest("http://localhost:3000/", { headers });

const BROWSER_USER_AGENTS = {
  chrome:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  safari:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
  firefox: "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0",
  edge: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
  mobileSafari:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
};

describe("isBot", () => {
  it.each(BOT_USER_AGENTS)("flags %s", (bot) => {
    expect(isBot(requestWith({ "user-agent": `Mozilla/5.0 (compatible; ${bot}/1.0)` }))).toBe(true);
  });

  it.each(Object.entries(BROWSER_USER_AGENTS))("lets %s through", (_, userAgent) => {
    expect(isBot(requestWith({ "user-agent": userAgent }))).toBe(false);
  });

  it("matches regardless of case", () => {
    expect(isBot(requestWith({ "user-agent": "gptbot/1.2" }))).toBe(true);
    expect(isBot(requestWith({ "user-agent": "CLAUDEBOT" }))).toBe(true);
  });

  it("treats a missing or empty user agent as not a bot", () => {
    expect(isBot(requestWith())).toBe(false);
    expect(isBot(requestWith({ "user-agent": "" }))).toBe(false);
  });
});

describe("getClientIp", () => {
  it("prefers cf-connecting-ip over the other proxy headers", () => {
    const request = requestWith({
      "cf-connecting-ip": "198.51.100.7",
      "x-real-ip": "203.0.113.10",
      "x-forwarded-for": "203.0.113.195",
    });

    expect(getClientIp(request)).toBe("198.51.100.7");
  });

  it("reads x-real-ip when present", () => {
    const request = requestWith({
      "x-real-ip": "203.0.113.10",
      "x-forwarded-for": "203.0.113.195",
    });

    expect(getClientIp(request)).toBe("203.0.113.10");
  });

  it("takes the first address from x-forwarded-for", () => {
    const request = requestWith({
      "x-forwarded-for": "203.0.113.195, 70.41.3.18, 150.172.238.178",
    });

    expect(getClientIp(request)).toBe("203.0.113.195");
  });

  it("falls back to unknown without proxy headers", () => {
    expect(getClientIp(requestWith())).toBe("unknown");
    expect(getClientIp(requestWith({ "x-forwarded-for": " , 70.41.3.18" }))).toBe("unknown");
  });
});

describe("normalizeIp", () => {
  it("strips the port from an IPv4 address", () => {
    expect(normalizeIp(" 203.0.113.10:8080 ")).toBe("203.0.113.10");
  });

  it("groups IPv6 addresses by their /64 network", () => {
    expect(normalizeIp("2001:db8:85a3:8d3:1319:8a2e:370:7348")).toBe("2001:db8:85a3:8d3::/64");
    expect(normalizeIp("[2001:db8:85a3:8d3::1]:443")).toBe("2001:db8:85a3:8d3::/64");
  });

  it("leaves short IPv6 addresses alone", () => {
    expect(normalizeIp("::1")).toBe("::1");
  });
});

describe("getClientIdentifier", () => {
  it("prefers the signed-in user", () => {
    expect(getClientIdentifier(requestWith({ "x-real-ip": "203.0.113.10" }), " ist100001 ")).toBe(
      "user:ist100001"
    );
  });

  it("uses the client IP for anonymous requests", () => {
    expect(getClientIdentifier(requestWith({ "x-real-ip": "203.0.113.10" }))).toBe("203.0.113.10");
  });

  it("falls back to the session cookie when the IP is unusable", () => {
    const request = requestWith({ cookie: "session=abcdefghijklmnopqrstuvwxyz" });

    expect(getClientIdentifier(request)).toBe("cookie:klmnopqrstuvwxyz");
  });

  it("falls back to user agent and language without a cookie", () => {
    const request = requestWith({
      "x-real-ip": "127.0.0.1",
      "user-agent": "curl/8.7.1",
      "accept-language": "pt-PT,pt;q=0.9",
    });

    expect(getClientIdentifier(request)).toBe("fallback:curl/8.7.1#pt-PT");
  });
});
