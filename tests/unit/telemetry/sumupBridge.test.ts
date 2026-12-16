// @vitest-environment node
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { SumUpBridgeStatePayload } from "@/types/shop/sumup";
import { setupMetricsHarness, valueOf, type MetricsHarness } from "./helpers/metricsHarness";

const mocks = vi.hoisted(() => ({
  txGet: vi.fn(),
  withSumUp: vi.fn(),
  redisSet: vi.fn(),
  redisGet: vi.fn(),
  emitPaymentUpdate: vi.fn(),
}));

vi.mock("@/lib/payments/sumup", () => ({
  withSumUp: mocks.withSumUp,
}));

vi.mock("@/lib/redis/client", () => ({
  getRedisClient: () => ({ set: mocks.redisSet, get: mocks.redisGet }),
}));

vi.mock("@/lib/redis/sessions", () => ({
  getRemainingSessionSeconds: vi.fn(),
  saveCheckoutSession: vi.fn(),
}));

vi.mock("@/lib/payments/broadcaster", () => ({
  paymentBroadcaster: { emitPaymentUpdate: mocks.emitPaymentUpdate },
}));

type BridgeModule = typeof import("@/lib/payments/sumupBridge");

let harness: MetricsHarness;
let bridge: BridgeModule;

const state: SumUpBridgeStatePayload = {
  jobId: "ORD-1-abcdef12",
  orderNumber: "ORD-1",
  orderNumbers: ["ORD-1"],
  amountCents: 1000,
  userId: "ist123",
  mode: "direct",
  returnPath: "/pt/shop/pos",
  exp: Date.now() + 60_000,
};

function transaction(overrides: Record<string, unknown> = {}) {
  return {
    status: "SUCCESSFUL",
    simple_status: "SUCCESSFUL",
    currency: "EUR",
    amount: 10,
    foreign_transaction_id: state.jobId,
    transaction_code: "TX-1",
    timestamp: new Date().toISOString(),
    ...overrides,
  };
}

beforeAll(async () => {
  process.env.SUMUP_MERCHANT_CODE = "merchant-test";
  harness = setupMetricsHarness();
  vi.resetModules();
  bridge = await import("@/lib/payments/sumupBridge");
});

beforeEach(() => {
  mocks.txGet.mockReset();
  mocks.withSumUp
    .mockReset()
    .mockImplementation((fn: (_client: unknown) => unknown) =>
      fn({ transactions: { get: mocks.txGet } })
    );
  mocks.redisSet.mockReset().mockResolvedValue("OK");
  mocks.redisGet.mockReset().mockResolvedValue(null);
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  delete process.env.SUMUP_MERCHANT_CODE;
  await harness.provider.shutdown();
});

async function bridgeCount(outcome: string): Promise<number> {
  return valueOf(harness.reader, "neiist.payments.outcomes", { provider: "sumup_bridge", outcome });
}

describe("SumUp Bridge payment telemetry", () => {
  it("records a paid outcome for a verified transaction", async () => {
    mocks.txGet.mockResolvedValue(transaction());
    const before = await bridgeCount("paid");

    const result = await bridge.verifyAndRedeemSumUpBridgeTx({ state });

    expect(result.ok).toBe(true);
    expect(await bridgeCount("paid")).toBe(before + 1);
  });

  it("records a failed outcome for an unsuccessful transaction", async () => {
    mocks.txGet.mockResolvedValue(transaction({ status: "CANCELLED", simple_status: "CANCELLED" }));
    const before = await bridgeCount("failed");

    const result = await bridge.verifyAndRedeemSumUpBridgeTx({ state });

    expect(result.ok).toBe(false);
    expect(await bridgeCount("failed")).toBe(before + 1);
  });

  it("records an error outcome for currency mismatches", async () => {
    mocks.txGet.mockResolvedValue(transaction({ currency: "USD" }));
    const before = await bridgeCount("error");

    const result = await bridge.verifyAndRedeemSumUpBridgeTx({ state });

    expect(result.ok).toBe(false);
    expect(await bridgeCount("error")).toBe(before + 1);
  });

  it("records an error outcome for replayed transactions", async () => {
    mocks.txGet.mockResolvedValue(transaction());
    mocks.redisSet.mockResolvedValue(null);
    mocks.redisGet.mockResolvedValue("ORD-OTHER");
    const before = await bridgeCount("error");

    const result = await bridge.verifyAndRedeemSumUpBridgeTx({ state });

    expect(result.ok).toBe(false);
    expect(await bridgeCount("error")).toBe(before + 1);
  });
});
