import { beforeEach, vi } from "vitest";
import { resetMockRedis } from "../fixtures/redis";

vi.mock("ioredis", async () => {
  const { MockRedis } = await import("../fixtures/redis");
  return { default: MockRedis };
});

beforeEach(() => resetMockRedis());
