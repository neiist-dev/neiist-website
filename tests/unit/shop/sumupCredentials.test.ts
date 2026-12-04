// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  formatSumUpError,
  getErrorStatus,
  SumUpAuthError,
  sumupErrorResponse,
  validateSumUpCredentials,
} from "@/lib/payments/sumup";

vi.mock("@/lib/db/repositories/shop.repository", () => ({ getOrderByNumber: vi.fn() }));
vi.mock("@/lib/shop/orders", () => ({ finalizePaidOrder: vi.fn() }));
vi.mock("@/lib/redis/sessions", () => ({ getCheckoutSession: vi.fn() }));

describe("validateSumUpCredentials", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it.each([
    ["SUMUP_API_KEY", { SUMUP_API_KEY: "", SUMUP_MERCHANT_CODE: "M123" }],
    ["SUMUP_MERCHANT_CODE", { SUMUP_API_KEY: "sup_sk_test", SUMUP_MERCHANT_CODE: "" }],
    ["both", { SUMUP_API_KEY: "", SUMUP_MERCHANT_CODE: "" }],
  ])("returns a 500 response when %s is missing", async (_, env) => {
    for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);

    const res = validateSumUpCredentials();

    expect(res?.status).toBe(500);
    await expect(res?.json()).resolves.toEqual({
      error: "Payment service misconfigured",
      status: 500,
    });
    expect(console.error).toHaveBeenCalledWith("Missing SUMUP_API_KEY or SUMUP_MERCHANT_CODE");
  });

  it("returns null when both credentials are set", () => {
    vi.stubEnv("SUMUP_API_KEY", "sup_sk_test");
    vi.stubEnv("SUMUP_MERCHANT_CODE", "M123");

    expect(validateSumUpCredentials()).toBeNull();
    expect(console.error).not.toHaveBeenCalled();
  });
});

describe("formatSumUpError", () => {
  it.each([
    [null, "Unknown error"],
    [undefined, "Unknown error"],
    ["", "Unknown error"],
    ["timeout", "timeout"],
    [new Error("boom"), "boom"],
    [{ status: 400, message: "bad" }, '{"status":400,"message":"bad"}'],
  ])("%j → %s", (input, expected) => {
    expect(formatSumUpError(input)).toBe(expected);
  });

  it("falls back to String() for values JSON cannot serialise", () => {
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    expect(formatSumUpError(circular)).toBe("[object Object]");
  });
});

describe("getErrorStatus", () => {
  it.each([
    [null, 500],
    ["oops", 500],
    [{ status: 404 }, 404],
    [{ response: { status: 401 } }, 401],
    [{ response: {} }, 500],
  ])("%j → %s", (input, expected) => {
    expect(getErrorStatus(input)).toBe(expected);
  });
});

describe("sumupErrorResponse", () => {
  it("maps auth errors to 502", async () => {
    const res = sumupErrorResponse(new SumUpAuthError());
    expect(res.status).toBe(502);
    await expect(res.json()).resolves.toEqual({
      error: "SumUp API key is invalid or expired",
      status: 502,
    });
  });

  it("defaults a string message to 400 and keeps details", async () => {
    const res = sumupErrorResponse("Bad amount", undefined, { field: "amount" });
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toEqual({
      error: "Bad amount",
      status: 400,
      details: { field: "amount" },
    });
  });

  it("takes the status from an API error object", async () => {
    const res = sumupErrorResponse({ response: { status: 404 } });
    expect(res.status).toBe(404);
    await expect(res.json()).resolves.toEqual({ error: "SumUp request failed", status: 404 });
  });
});
