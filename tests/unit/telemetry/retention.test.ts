// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { setupMetricsHarness, valueOf, type MetricsHarness } from "./helpers/metricsHarness";

const mocks = vi.hoisted(() => ({
  removeDeletedUserOrdersPII: vi.fn(),
}));

vi.mock("@/lib/db/repositories/user.repository", () => ({
  removeDeletedUserOrdersPII: mocks.removeDeletedUserOrdersPII,
}));

type RetentionModule = typeof import("@/lib/dataRetentionScheduler");

let harness: MetricsHarness;
let retention: RetentionModule;

beforeAll(async () => {
  harness = setupMetricsHarness();
  delete (globalThis as { __neiistDataRetentionScheduled?: boolean })
    .__neiistDataRetentionScheduled;
  vi.resetModules();
  retention = await import("@/lib/dataRetentionScheduler");
});

beforeEach(() => {
  mocks.removeDeletedUserOrdersPII.mockReset();
});

afterAll(async () => {
  await harness.provider.shutdown();
});

describe("data retention telemetry", () => {
  it("records the retention heartbeat after a successful cleanup", async () => {
    mocks.removeDeletedUserOrdersPII.mockResolvedValue(undefined);
    const before = Date.now();

    await retention.runMonthlyRetentionCleanup();

    const heartbeat = await valueOf(harness.reader, "neiist.retention.last_success");
    expect(heartbeat).toBeGreaterThanOrEqual(before);
  });

  it("does not move the heartbeat when the cleanup fails", async () => {
    const heartbeatBefore = await valueOf(harness.reader, "neiist.retention.last_success");
    mocks.removeDeletedUserOrdersPII.mockRejectedValue(new Error("db down"));

    await expect(retention.runMonthlyRetentionCleanup()).rejects.toThrow("db down");

    const heartbeatAfter = await valueOf(harness.reader, "neiist.retention.last_success");
    expect(heartbeatAfter).toBe(heartbeatBefore);
  });
});
