// @vitest-environment node
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  collectPoints,
  setupMetricsHarness,
  valueOf,
  type MetricsHarness,
} from "./helpers/metricsHarness";

type ProxyFn = (typeof import("@/proxy"))["proxy"];

let harness: MetricsHarness;
let proxy: ProxyFn;

beforeAll(async () => {
  harness = setupMetricsHarness();
  vi.resetModules();
  proxy = (await import("@/proxy")).proxy;
});

afterAll(async () => {
  await harness.provider.shutdown();
});

function request(path: string, options: { ua?: string; ip?: string } = {}): NextRequest {
  return new NextRequest(`https://neiist.test${path}`, {
    headers: {
      "user-agent": options.ua ?? "Mozilla/5.0 (X11; Linux x86_64) test-browser",
      "x-forwarded-for": options.ip ?? "203.0.113.1",
    },
  });
}

describe("proxy business telemetry", () => {
  it("counts rejected bots with the matched agent name", async () => {
    const response = await proxy(
      request("/", { ua: "Mozilla/5.0 (compatible; GPTBot/1.0; +https://openai.com)" })
    );

    expect(response.status).toBe(403);
    expect(await valueOf(harness.reader, "neiist.bots.blocked", { bot: "GPTBot" })).toBe(1);
  });

  it("counts allowed rate limit evaluations", async () => {
    const response = await proxy(request("/api/auth/login", { ip: "198.51.100.10" }));

    expect(response.status).toBe(200);
    expect(
      await valueOf(harness.reader, "neiist.ratelimit.decisions", {
        route: "/api/auth/login",
        outcome: "allowed",
      })
    ).toBe(1);
  });

  it("counts blocked rate limit evaluations", async () => {
    const ip = "198.51.100.20";
    for (let attempt = 0; attempt < 61; attempt += 1) {
      await proxy(request("/api/auth/login", { ip }));
    }

    expect(
      await valueOf(harness.reader, "neiist.ratelimit.decisions", {
        route: "/api/auth/login",
        outcome: "allowed",
      })
    ).toBe(61);
    expect(
      await valueOf(harness.reader, "neiist.ratelimit.decisions", {
        route: "/api/auth/login",
        outcome: "blocked",
      })
    ).toBe(1);
  });

  it("normalizes dynamic route segments out of metric attributes", async () => {
    const ip = "198.51.100.30";
    for (let attempt = 0; attempt < 31; attempt += 1) {
      await proxy(request(`/api/admin/users/${attempt + 1}`, { ip }));
    }

    const points = await collectPoints(harness.reader);
    const routePoints = points.filter((point) => point.name === "neiist.ratelimit.decisions");
    const routes = routePoints.map((point) => String(point.attributes.route));

    expect(routes).toContain("/api/admin/users");
    expect(routes.every((route) => !/\d/.test(route))).toBe(true);
  });
});
