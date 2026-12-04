// @vitest-environment node
import { describe, expect, it } from "vitest";
import { verifyMbWayNotificationSignature } from "@/lib/payments/ifthenpay";
import { verifyBridgeState } from "@/lib/payments/sumupBridge";
import { getRedisClient } from "@/lib/redis/client";
import { verifyJWTWebCrypto } from "@/lib/security/jwt";
import { mapNotionResultToPage } from "@/types/notion";
import { parseNotionPageToEvent } from "@/utils/eventsUtils";
import { extractCourses } from "@/utils/userUtils";
import { createSessionToken } from "../fixtures/auth";
import { createMockNotionEventPage } from "../fixtures/calendar";
import { createMockFenixPerson } from "../fixtures/fenix";
import { createMockMbWayWebhookPayload, signMockMbWayWebhook } from "../fixtures/ifthenpay";
import { MockRedis } from "../fixtures/redis";
import { createMockSumUpBridgeState, signMockSumUpBridgeState } from "../fixtures/sumup";
import { TEST_PERSONAS } from "../fixtures/testPersonas";

describe("mock factories match the application", () => {
  it("creates a session token the app verifies", () => {
    const payload = verifyJWTWebCrypto(createSessionToken(TEST_PERSONAS.coordinator));

    expect(payload).toMatchObject({ istid: "ist100002", roles: ["coordinator"] });
  });

  it("signs an MB WAY webhook the app verifies", () => {
    const { RequestId } = createMockMbWayWebhookPayload();
    const signature = signMockMbWayWebhook({ orderId: "ORD-1", amount: "12.50", RequestId });

    expect(verifyMbWayNotificationSignature(signature, "ORD-1", 12.5, RequestId)).toBe(true);
    expect(verifyMbWayNotificationSignature(signature, "ORD-1", 99, RequestId)).toBe(false);
  });

  it("signs a SumUp bridge state the app verifies", () => {
    const state = createMockSumUpBridgeState({ orderNumber: "ORD-2" });

    expect(verifyBridgeState(signMockSumUpBridgeState(state))).toEqual(state);
    expect(verifyBridgeState(signMockSumUpBridgeState({ ...state, exp: 0 }))).toBeNull();
  });

  it("creates a Notion page the app parses into an event", () => {
    const page = createMockNotionEventPage({ id: "page-1" });

    expect(parseNotionPageToEvent(mapNotionResultToPage(page))).toMatchObject({
      id: "page-1",
      title: "Test Event",
      date: "2030-01-15T18:00:00.000Z",
      teams: ["Dev-Team"],
      public: true,
    });
  });

  it("creates a Fénix person whose courses the app extracts", () => {
    const person = createMockFenixPerson();

    expect(extractCourses(person.roles?.student?.registrations)).toEqual([
      "Engenharia Informática e de Computadores - Taguspark",
    ]);
  });
});

describe("unit test environment", () => {
  it("replaces ioredis with the in-memory mock", async () => {
    const redis = getRedisClient();

    expect(redis).toBeInstanceOf(MockRedis);
    expect(await redis.set("lock", "a", "EX", 60, "NX")).toBe("OK");
    expect(await redis.set("lock", "b", "EX", 60, "NX")).toBeNull();
    expect(await redis.get("lock")).toBe("a");
  });

  it("blocks requests to external hosts", async () => {
    await expect(fetch("https://api.sumup.com/v0.1/me")).rejects.toThrow("Blocked external");
  });
});
