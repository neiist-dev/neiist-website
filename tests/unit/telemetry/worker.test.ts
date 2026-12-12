// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { setupMetricsHarness, valueOf, type MetricsHarness } from "./helpers/metricsHarness";

const mocks = vi.hoisted(() => ({
  pumpDueJobs: vi.fn(),
  scheduleDelayedJob: vi.fn(),
  moveToDeadLetter: vi.fn(),
  executeEventTicketHook: vi.fn(),
  cancelExpiredReservation: vi.fn(),
  cancelOrderNoCache: vi.fn(),
  getOrderByNumberNoCache: vi.fn(),
}));

vi.mock("@/lib/redis/client", () => ({
  createDedicatedRedisClient: () => ({ xack: vi.fn().mockResolvedValue(1) }),
  getRedisClient: () => ({}),
}));

vi.mock("@/lib/redis/queue", () => ({
  pumpDueJobs: mocks.pumpDueJobs,
  scheduleDelayedJob: mocks.scheduleDelayedJob,
  moveToDeadLetter: mocks.moveToDeadLetter,
  triggerDebouncedCalendarSync: vi.fn(),
}));

vi.mock("@/lib/backgroundTask", () => ({
  runBackgroundTask: (_scope: string, _name: string, task: () => Promise<unknown>) => task(),
}));

vi.mock("@/lib/shop/orders", () => ({
  executeEventTicketHook: mocks.executeEventTicketHook,
}));

vi.mock("@/lib/db/repositories/shop.repository", () => ({
  cancelExpiredReservation: mocks.cancelExpiredReservation,
  cancelOrderNoCache: mocks.cancelOrderNoCache,
  getOrderByNumberNoCache: mocks.getOrderByNumberNoCache,
}));

type WorkerModule = typeof import("@/lib/redis/worker");

let harness: MetricsHarness;
let worker: WorkerModule;

const clientMock = { xack: vi.fn() };
const client = clientMock as unknown as Parameters<WorkerModule["handleStreamEntries"]>[0];

function message(id: string, job: Record<string, unknown>): [string, string[]] {
  return [id, ["payload", JSON.stringify(job)]];
}

const eventHookJob = {
  type: "event_hook",
  order_number: "ORD-1",
  event_id: "1",
  user_istid: "ist123",
};

beforeAll(async () => {
  harness = setupMetricsHarness();
  vi.resetModules();
  worker = await import("@/lib/redis/worker");
});

beforeEach(() => {
  clientMock.xack.mockReset().mockResolvedValue(1);
  mocks.scheduleDelayedJob.mockReset().mockResolvedValue("1");
  mocks.moveToDeadLetter.mockReset().mockResolvedValue(undefined);
  mocks.executeEventTicketHook.mockReset().mockResolvedValue(undefined);
  mocks.cancelExpiredReservation.mockReset().mockResolvedValue(true);
  mocks.cancelOrderNoCache.mockReset().mockResolvedValue(true);
  mocks.getOrderByNumberNoCache.mockReset().mockResolvedValue(null);
});

afterAll(async () => {
  await harness.provider.shutdown();
});

async function jobCount(type: string, outcome: string): Promise<number> {
  return valueOf(harness.reader, "neiist.redis.worker.jobs", { type, outcome });
}

describe("Redis worker telemetry", () => {
  it("records acknowledged jobs", async () => {
    const before = await jobCount("event_hook", "ack");

    await worker.handleStreamEntries(client, [message("1-0", eventHookJob)]);

    expect(await jobCount("event_hook", "ack")).toBe(before + 1);
    expect(clientMock.xack).toHaveBeenCalledWith("jobs:stream", "job_workers", "1-0");
  });

  it("records retried jobs", async () => {
    mocks.executeEventTicketHook.mockRejectedValue(new Error("boom"));
    const before = await jobCount("event_hook", "retry");

    await worker.handleStreamEntries(client, [message("2-0", eventHookJob)]);

    expect(mocks.scheduleDelayedJob).toHaveBeenCalledTimes(1);
    expect(await jobCount("event_hook", "retry")).toBe(before + 1);
  });

  it("records jobs moved to the dead letter queue", async () => {
    mocks.executeEventTicketHook.mockRejectedValue(new Error("boom"));
    const before = await jobCount("event_hook", "dlq");

    await worker.handleStreamEntries(client, [message("3-0", { ...eventHookJob, attempt: 4 })]);

    expect(mocks.moveToDeadLetter).toHaveBeenCalledTimes(1);
    expect(await jobCount("event_hook", "dlq")).toBe(before + 1);
  });

  it("records orders cancelled by the expire job", async () => {
    const before = await valueOf(harness.reader, "neiist.orders.autocancelled");

    await worker.processJob({ type: "expire", order_number: "ORD-2" });

    expect(await valueOf(harness.reader, "neiist.orders.autocancelled")).toBe(before + 1);
  });

  it("records the pump heartbeat after a successful pump", async () => {
    mocks.pumpDueJobs.mockResolvedValue(3);
    const before = Date.now();

    await worker.pumpOnce();

    const heartbeat = await valueOf(harness.reader, "neiist.worker.last_pump");
    expect(heartbeat).toBeGreaterThanOrEqual(before);
  });
});
