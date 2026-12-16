// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { MBWAY_STATUS } from "@/types/shop/ifthenpay";
import { setupMetricsHarness, valueOf, type MetricsHarness } from "./helpers/metricsHarness";

const mocks = vi.hoisted(() => ({
  redisGet: vi.fn(),
  redisSet: vi.fn(),
  finalizePaidOrders: vi.fn(),
  syncUserPhone: vi.fn(),
  emitPaymentUpdate: vi.fn(),
}));

vi.mock("@/lib/redis/client", () => ({
  getRedisClient: () => ({ get: mocks.redisGet, set: mocks.redisSet }),
}));

vi.mock("@/lib/shop/orders", () => ({
  finalizePaidOrders: mocks.finalizePaidOrders,
}));

vi.mock("@/lib/db/repositories/user.repository", () => ({
  syncUserPhone: mocks.syncUserPhone,
}));

vi.mock("@/lib/payments/broadcaster", () => ({
  paymentBroadcaster: { emitPaymentUpdate: mocks.emitPaymentUpdate },
}));

type IfThenPayModule = typeof import("@/lib/payments/ifthenpay");

let harness: MetricsHarness;
let ifthenpay: IfThenPayModule;

const cachedRequest = {
  requestId: "REQ-1",
  orderNumber: "ORD-1",
  orderNumbers: ["ORD-1"],
  phone: "351#912345678",
};

beforeAll(async () => {
  harness = setupMetricsHarness();
  vi.resetModules();
  ifthenpay = await import("@/lib/payments/ifthenpay");
});

beforeEach(() => {
  mocks.redisGet.mockReset();
  mocks.redisSet.mockReset().mockResolvedValue("OK");
  mocks.finalizePaidOrders.mockReset();
  mocks.syncUserPhone.mockReset();
  mocks.emitPaymentUpdate.mockReset();
});

afterAll(async () => {
  await harness.provider.shutdown();
});

async function mbwayCount(outcome: string): Promise<number> {
  return valueOf(harness.reader, "neiist.payments.outcomes", { provider: "mbway", outcome });
}

function handle(statusCode: string) {
  return ifthenpay.handleMbWayStatusUpdate({
    requestId: cachedRequest.requestId,
    statusCode,
    verifiedBy: "test",
  });
}

describe("MB Way payment telemetry", () => {
  it("records a paid outcome after a successful settlement", async () => {
    mocks.redisGet.mockResolvedValue(JSON.stringify(cachedRequest));
    mocks.finalizePaidOrders.mockResolvedValue({
      success: true,
      orders: [{ user_istid: "ist123" }],
      alreadyProcessed: false,
    });
    const before = await mbwayCount("paid");

    const result = await handle(MBWAY_STATUS.PAID);

    expect(result.status).toBe("paid");
    expect(await mbwayCount("paid")).toBe(before + 1);
  });

  it("records a failed outcome when settlement fails", async () => {
    mocks.redisGet.mockResolvedValue(JSON.stringify(cachedRequest));
    mocks.finalizePaidOrders.mockResolvedValue({ success: false, error: "boom", statusCode: 500 });
    const before = await mbwayCount("failed");

    const result = await handle(MBWAY_STATUS.PAID);

    expect(result.status).toBe("failed");
    expect(await mbwayCount("failed")).toBe(before + 1);
  });

  it("records a failed outcome when the request is unknown", async () => {
    mocks.redisGet.mockResolvedValue(null);
    const before = await mbwayCount("failed");

    const result = await handle(MBWAY_STATUS.PAID);

    expect(result.status).toBe("failed");
    expect(await mbwayCount("failed")).toBe(before + 1);
  });

  it("records declined and expired outcomes", async () => {
    mocks.redisGet.mockResolvedValue(JSON.stringify(cachedRequest));
    const declinedBefore = await mbwayCount("declined");
    const expiredBefore = await mbwayCount("expired");

    await handle(MBWAY_STATUS.DECLINED);
    await handle(MBWAY_STATUS.EXPIRED);

    expect(await mbwayCount("declined")).toBe(declinedBefore + 1);
    expect(await mbwayCount("expired")).toBe(expiredBefore + 1);
  });

  it("does not double count a status transition already cached", async () => {
    mocks.redisGet.mockResolvedValue(JSON.stringify({ ...cachedRequest, status: "declined" }));
    const before = await mbwayCount("declined");

    await handle(MBWAY_STATUS.DECLINED);

    expect(await mbwayCount("declined")).toBe(before);
  });
});
