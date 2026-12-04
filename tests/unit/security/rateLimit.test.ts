// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getRateLimitRule } from "@/lib/security/rateLimitRules";

const MIN = 60_000;
const HOUR = 60 * MIN;
const CLEANUP_THRESHOLD = 5000;

describe("rateLimit", () => {
  let rateLimit: typeof import("@/lib/security/rateLimitUtils").rateLimit;

  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    vi.resetModules();
    ({ rateLimit } = await import("@/lib/security/rateLimitUtils"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows requests within the limit and counts down", () => {
    const start = Date.now();

    expect(rateLimit("client", 3, MIN)).toEqual({
      success: true,
      remaining: 2,
      reset: start + MIN,
    });
    vi.advanceTimersByTime(1000);
    expect(rateLimit("client", 3, MIN)).toMatchObject({ success: true, remaining: 1 });
    expect(rateLimit("client", 3, MIN)).toMatchObject({ success: true, remaining: 0 });
  });

  it("rejects once the limit is reached, with the reset of the oldest request", () => {
    const start = Date.now();
    rateLimit("client", 2, MIN);
    vi.advanceTimersByTime(1000);
    rateLimit("client", 2, MIN);

    expect(rateLimit("client", 2, MIN)).toEqual({
      success: false,
      remaining: 0,
      reset: start + MIN,
    });
  });

  it("keeps separate buckets per identifier", () => {
    rateLimit("first", 1, MIN);

    expect(rateLimit("first", 1, MIN).success).toBe(false);
    expect(rateLimit("second", 1, MIN).success).toBe(true);
  });

  it("restores the quota once the window has passed", () => {
    rateLimit("client", 1, MIN);
    vi.advanceTimersByTime(MIN - 1);
    expect(rateLimit("client", 1, MIN).success).toBe(false);

    vi.advanceTimersByTime(1);
    expect(rateLimit("client", 1, MIN)).toMatchObject({ success: true, remaining: 0 });
  });

  it("slides the window instead of resetting it all at once", () => {
    rateLimit("client", 2, MIN);
    vi.advanceTimersByTime(30_000);
    rateLimit("client", 2, MIN);
    vi.advanceTimersByTime(30_000);

    expect(rateLimit("client", 2, MIN).success).toBe(true);
    expect(rateLimit("client", 2, MIN).success).toBe(false);
  });

  const exhaustVictimThenWaitPastStale = (otherClients: number) => {
    rateLimit("victim", 1, 2 * HOUR);
    for (let i = 0; i < otherClients; i++) rateLimit(`client-${i}`, 1, MIN);
    vi.advanceTimersByTime(HOUR + 1);
  };

  it("drops stale buckets once the store reaches the cleanup threshold", () => {
    exhaustVictimThenWaitPastStale(CLEANUP_THRESHOLD);

    expect(rateLimit("victim", 1, 2 * HOUR).success).toBe(true);
  });

  it("keeps stale buckets while the store is below the threshold", () => {
    exhaustVictimThenWaitPastStale(CLEANUP_THRESHOLD - 2);

    expect(rateLimit("victim", 1, 2 * HOUR).success).toBe(false);
  });
});

describe("getRateLimitRule", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ["/api/auth/login", { limit: 60, windowMs: MIN }],
    ["/api/auth/callback", { limit: 20, windowMs: MIN }],
    ["/api/user/verify-email/some-token", { limit: 5, windowMs: 15 * MIN }],
    ["/api/admin/users", { limit: 30, windowMs: MIN, useUser: true }],
    ["/api/voting/sync", { limit: 60, windowMs: MIN, useUser: true }],
    ["/api/shop/products", { limit: 60, windowMs: MIN }],
    ["/api/auth/logout", { limit: 60, windowMs: MIN }],
  ])("limits %s", (pathname, rule) => {
    expect(getRateLimitRule(pathname, "GET")).toEqual(rule);
  });

  it.each(["/api/user/photo/ist100001", "/api/shop/photo/42", "/api/voting/photo/7"])(
    "leaves image reads on %s unthrottled",
    (pathname) => {
      expect(getRateLimitRule(pathname)).toBeNull();
      expect(getRateLimitRule(pathname, "get")).toBeNull();
    }
  );

  it("still limits writes to image endpoints", () => {
    expect(getRateLimitRule("/api/user/photo/ist100001", "POST")).toEqual({
      limit: 60,
      windowMs: MIN,
    });
  });

  it("ignores routes outside the API", () => {
    expect(getRateLimitRule("/shop")).toBeNull();
    expect(getRateLimitRule("/")).toBeNull();
  });

  it("turns rate limiting off in development", () => {
    vi.stubEnv("NODE_ENV", "development");

    expect(getRateLimitRule("/api/auth/login")).toBeNull();
  });
});
