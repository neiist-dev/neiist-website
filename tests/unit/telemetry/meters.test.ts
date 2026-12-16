// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  collectPoints,
  pointNames,
  setupMetricsHarness,
  type MetricsHarness,
} from "./helpers/metricsHarness";

type MetersModule = typeof import("@/lib/telemetry/meters");

let harness: MetricsHarness;
let meters: MetersModule;

beforeAll(async () => {
  harness = setupMetricsHarness();
  vi.resetModules();
  meters = await import("@/lib/telemetry/meters");
});

afterAll(async () => {
  await harness.provider.shutdown();
});

describe("custom business meters", () => {
  it("uses the neiist. prefix for every instrument", async () => {
    meters.ratelimitCounter.add(1, { route: "/api/test", outcome: "allowed" });
    meters.botCounter.add(1, { bot: "GPTBot" });
    meters.ordersCounter.add(1, { method: "cash", status: "paid" });
    meters.autoCancelCounter.add(1);
    meters.paymentOutcomesCounter.add(1, { provider: "mbway", outcome: "paid" });
    meters.workerJobsCounter.add(1, { type: "expire", outcome: "ack" });
    meters.stockHoldsCounter.add(1, { outcome: "acquired" });

    const names = await pointNames(harness.reader);

    expect(names).toEqual(
      expect.arrayContaining([
        "neiist.ratelimit.decisions",
        "neiist.bots.blocked",
        "neiist.orders",
        "neiist.orders.autocancelled",
        "neiist.payments.outcomes",
        "neiist.redis.worker.jobs",
        "neiist.redis.holds",
      ])
    );
    expect(names.every((name) => name.startsWith("neiist."))).toBe(true);
  });

  it("keeps only low-cardinality attributes", async () => {
    const points = await collectPoints(harness.reader);
    const byName = (name: string) => points.filter((point) => point.name === name);

    expect(byName("neiist.ratelimit.decisions")[0].attributes).toEqual({
      route: "/api/test",
      outcome: "allowed",
    });
    expect(byName("neiist.bots.blocked")[0].attributes).toEqual({ bot: "GPTBot" });
    expect(byName("neiist.orders")[0].attributes).toEqual({ method: "cash", status: "paid" });
    expect(byName("neiist.payments.outcomes")[0].attributes).toEqual({
      provider: "mbway",
      outcome: "paid",
    });
    expect(byName("neiist.redis.worker.jobs")[0].attributes).toEqual({
      type: "expire",
      outcome: "ack",
    });
    expect(byName("neiist.redis.holds")[0].attributes).toEqual({ outcome: "acquired" });
  });

  it("does not report heartbeats before the first run", async () => {
    const names = await pointNames(harness.reader);

    expect(names).not.toContain("neiist.worker.last_pump");
    expect(names).not.toContain("neiist.retention.last_success");
  });

  it("reports worker and retention heartbeats after their runs", async () => {
    const before = Date.now();
    meters.recordWorkerPumpHeartbeat();
    meters.recordRetentionHeartbeat();

    const points = await collectPoints(harness.reader);
    const pump = points.find((point) => point.name === "neiist.worker.last_pump");
    const retention = points.find((point) => point.name === "neiist.retention.last_success");

    expect(pump?.value).toBeGreaterThanOrEqual(before);
    expect(retention?.value).toBeGreaterThanOrEqual(before);
    expect(pump?.attributes).toEqual({});
    expect(retention?.attributes).toEqual({});
  });
});
