// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Order } from "@/types/shop/order";
import { setupMetricsHarness, valueOf, type MetricsHarness } from "./helpers/metricsHarness";

const mocks = vi.hoisted(() => ({
  setCartIdOrderNumber: vi.fn(),
  discardCheckoutSession: vi.fn(),
  getCheckoutSession: vi.fn(),
  enqueueStreamJob: vi.fn(),
  scheduleDelayedJob: vi.fn(),
  sendEmail: vi.fn(),
  sendEventTicketEmail: vi.fn(),
  getProductNoCache: vi.fn(),
  getOrderByNumber: vi.fn(),
  getOrderByNumberNoCache: vi.fn(),
  createOrder: vi.fn(),
  settleOrdersBatch: vi.fn(),
  getActivityByIdNoCache: vi.fn(),
  signUpToEventNoCache: vi.fn(),
  getUserNoCache: vi.fn(),
}));

vi.mock("@/lib/redis/sessions", () => ({
  setCartIdOrderNumber: mocks.setCartIdOrderNumber,
  discardCheckoutSession: mocks.discardCheckoutSession,
  getCheckoutSession: mocks.getCheckoutSession,
}));

vi.mock("@/lib/redis/client", () => ({
  getRedisClient: () => ({
    set: vi.fn().mockResolvedValue("OK"),
    del: vi.fn().mockResolvedValue(1),
  }),
}));

vi.mock("@/lib/redis/queue", () => ({
  enqueueStreamJob: mocks.enqueueStreamJob,
  scheduleDelayedJob: mocks.scheduleDelayedJob,
}));

vi.mock("@/lib/email", () => ({
  sendEmail: mocks.sendEmail,
  sendEventTicketEmail: mocks.sendEventTicketEmail,
}));

vi.mock("@/lib/db/repositories/shop.repository", () => ({
  createOrder: mocks.createOrder,
  getOrderByNumber: mocks.getOrderByNumber,
  getOrderByNumberNoCache: mocks.getOrderByNumberNoCache,
  getProductNoCache: mocks.getProductNoCache,
  settleOrdersBatch: mocks.settleOrdersBatch,
}));

vi.mock("@/lib/db/repositories/event.repository", () => ({
  getActivityByIdNoCache: mocks.getActivityByIdNoCache,
  signUpToEventNoCache: mocks.signUpToEventNoCache,
}));

vi.mock("@/lib/db/repositories/user.repository", () => ({
  getUserNoCache: mocks.getUserNoCache,
}));

type OrdersModule = typeof import("@/lib/shop/orders");

let harness: MetricsHarness;
let orders: OrdersModule;

beforeAll(async () => {
  harness = setupMetricsHarness();
  vi.resetModules();
  orders = await import("@/lib/shop/orders");
});

afterAll(async () => {
  await harness.provider.shutdown();
});

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    order_number: "ORD-TEST",
    customer_name: "Test",
    items: [],
    total_amount: 10,
    created_at: new Date().toISOString(),
    status: "paid",
    ...overrides,
  };
}

async function ordersCount(method: string, status: string): Promise<number> {
  return valueOf(harness.reader, "neiist.orders", { method, status });
}

async function paymentCount(provider: string, outcome: string): Promise<number> {
  return valueOf(harness.reader, "neiist.payments.outcomes", { provider, outcome });
}

describe("shop order telemetry", () => {
  it("records paid cash orders and the cash payment outcome", async () => {
    const paidBefore = await ordersCount("cash", "paid");
    const cashBefore = await paymentCount("cash", "paid");

    await orders.runPaidOrderSideEffects(makeOrder({ payment_method: "cash" }), {});

    expect(await ordersCount("cash", "paid")).toBe(paidBefore + 1);
    expect(await paymentCount("cash", "paid")).toBe(cashBefore + 1);
  });

  it("records paid orders without double counting non-cash providers", async () => {
    const paidBefore = await ordersCount("mbway", "paid");
    const cashBefore = await paymentCount("cash", "paid");

    await orders.runPaidOrderSideEffects(makeOrder({ payment_method: "mbway" }), {});

    expect(await ordersCount("mbway", "paid")).toBe(paidBefore + 1);
    expect(await paymentCount("cash", "paid")).toBe(cashBefore);
  });

  it("records pending orders with the chosen payment method", async () => {
    const before = await ordersCount("mbway", "pending");
    mocks.scheduleDelayedJob.mockResolvedValue("1");

    await orders.runPendingOrderSideEffects(
      makeOrder({ status: "pending", payment_method: "mbway" }),
      "mbway"
    );

    expect(await ordersCount("mbway", "pending")).toBe(before + 1);
  });

  it("falls back to a bounded method label when the order has none", async () => {
    const before = await ordersCount("unknown", "pending");

    await orders.runPendingOrderSideEffects(makeOrder({ status: "pending" }), undefined);

    expect(await ordersCount("unknown", "pending")).toBe(before + 1);
  });
});
