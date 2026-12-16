// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Order } from "@/types/shop/order";
import { setupMetricsHarness, valueOf, type MetricsHarness } from "./helpers/metricsHarness";

const mocks = vi.hoisted(() => ({
  checkoutGet: vi.fn(),
  checkoutProcess: vi.fn(),
  getOrderByNumber: vi.fn(),
  getCheckoutSession: vi.fn(),
  finalizePaidOrder: vi.fn(),
}));

vi.mock("@sumup/sdk", () => ({
  default: class MockSumUp {
    checkouts = {
      get: mocks.checkoutGet,
      process: mocks.checkoutProcess,
    };
  },
}));

vi.mock("@/lib/db/repositories/shop.repository", () => ({
  getOrderByNumber: mocks.getOrderByNumber,
}));

vi.mock("@/lib/redis/sessions", () => ({
  getCheckoutSession: mocks.getCheckoutSession,
}));

vi.mock("@/lib/redis/client", () => ({
  getRedisClient: () => ({
    get: vi.fn().mockResolvedValue(null),
    set: vi.fn().mockResolvedValue("OK"),
  }),
}));

vi.mock("@/lib/shop/orders", () => ({
  finalizePaidOrder: mocks.finalizePaidOrder,
}));

type SumUpModule = typeof import("@/lib/payments/sumup");

let harness: MetricsHarness;
let sumup: SumUpModule;

const orderNumber = "ORD-SUMUP-1";
const checkoutId = "checkout-1";

const order = {
  order_number: orderNumber,
  customer_name: "Test",
  items: [],
  total_amount: 10,
  created_at: new Date().toISOString(),
  status: "pending",
  payment_method: "sumup",
  payment_reference: checkoutId,
  user_istid: null,
} as unknown as Order;

function checkout(overrides: Record<string, unknown> = {}) {
  return {
    id: checkoutId,
    amount: 10,
    currency: "EUR",
    checkout_reference: orderNumber,
    status: "PAID",
    transaction_code: "TX-1",
    ...overrides,
  };
}

beforeAll(async () => {
  process.env.SUMUP_API_KEY = "test-api-key";
  harness = setupMetricsHarness();
  vi.resetModules();
  sumup = await import("@/lib/payments/sumup");
});

beforeEach(() => {
  mocks.checkoutGet.mockReset();
  mocks.checkoutProcess.mockReset();
  mocks.getOrderByNumber.mockReset().mockResolvedValue(order);
  mocks.getCheckoutSession.mockReset().mockResolvedValue(null);
  mocks.finalizePaidOrder.mockReset().mockResolvedValue({
    success: true,
    alreadyProcessed: false,
  });
});

afterAll(async () => {
  delete process.env.SUMUP_API_KEY;
  await harness.provider.shutdown();
});

async function sumupCount(outcome: string): Promise<number> {
  return valueOf(harness.reader, "neiist.payments.outcomes", { provider: "sumup", outcome });
}

function verify() {
  return sumup.verifyAndSettleSumUpCheckout({
    orderNumber,
    checkoutId,
    verifiedBy: "test",
  });
}

describe("SumUp payment telemetry", () => {
  it("records a paid outcome", async () => {
    mocks.checkoutGet.mockResolvedValue(checkout());
    const before = await sumupCount("paid");

    const result = await verify();

    expect(result.success).toBe(true);
    expect(await sumupCount("paid")).toBe(before + 1);
  });

  it("records failed and pending outcomes", async () => {
    const failedBefore = await sumupCount("failed");
    const pendingBefore = await sumupCount("pending");

    mocks.checkoutGet.mockResolvedValue(checkout({ status: "FAILED" }));
    await verify();
    mocks.checkoutGet.mockResolvedValue(checkout({ status: "PENDING" }));
    await verify();

    expect(await sumupCount("failed")).toBe(failedBefore + 1);
    expect(await sumupCount("pending")).toBe(pendingBefore + 1);
  });

  it("records an error outcome for amount mismatches", async () => {
    mocks.checkoutGet.mockResolvedValue(checkout({ amount: 11 }));
    const before = await sumupCount("error");

    const result = await verify();

    expect(result.success).toBe(false);
    expect(await sumupCount("error")).toBe(before + 1);
  });
});
