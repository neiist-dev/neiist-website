// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { setupMetricsHarness, valueOf, type MetricsHarness } from "./helpers/metricsHarness";

const redisMocks = vi.hoisted(() => ({ eval: vi.fn() }));

vi.mock("@/lib/redis/client", () => ({
  getRedisClient: () => ({ eval: redisMocks.eval }),
}));

type HoldsModule = typeof import("@/lib/redis/holds");

let harness: MetricsHarness;
let holds: HoldsModule;

const items = [{ productId: 1, variantId: null, quantity: 1 }];
const moreItems = [
  { productId: 1, variantId: null, quantity: 1 },
  { productId: 2, variantId: null, quantity: 1 },
];
const pgStocks = { "stock:hold:1:0": 5, "stock:hold:2:0": 5 };

beforeAll(async () => {
  harness = setupMetricsHarness();
  vi.resetModules();
  holds = await import("@/lib/redis/holds");
});

afterAll(async () => {
  await harness.provider.shutdown();
});

async function holdsCount(outcome: string): Promise<number> {
  return valueOf(harness.reader, "neiist.redis.holds", { outcome });
}

describe("stock hold telemetry", () => {
  it("records an acquired hold", async () => {
    const before = await holdsCount("acquired");
    redisMocks.eval.mockReset().mockResolvedValue(1);

    await expect(holds.reserveStockHolds("ORD-ACQUIRE", items, pgStocks)).resolves.toBe(true);

    expect(await holdsCount("acquired")).toBe(before + 1);
  });

  it("records a conflict and rolls back partial holds", async () => {
    const conflictsBefore = await holdsCount("conflict");
    const releasesBefore = await holdsCount("released");
    redisMocks.eval
      .mockReset()
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(0)
      .mockResolvedValue(1);

    await expect(holds.reserveStockHolds("ORD-CONFLICT", moreItems, pgStocks)).resolves.toBe(false);

    expect(await holdsCount("conflict")).toBe(conflictsBefore + 1);
    expect(await holdsCount("released")).toBe(releasesBefore + 1);
  });

  it("records a released hold", async () => {
    const before = await holdsCount("released");
    redisMocks.eval.mockReset().mockResolvedValue(1);

    await holds.releaseStockHolds("ORD-RELEASE", items);

    expect(await holdsCount("released")).toBe(before + 1);
  });

  it("records an expired hold when nothing was left to release", async () => {
    const before = await holdsCount("expired");
    redisMocks.eval.mockReset().mockResolvedValue(0);

    await holds.releaseStockHolds("ORD-EXPIRED", items);

    expect(await holdsCount("expired")).toBe(before + 1);
  });
});
