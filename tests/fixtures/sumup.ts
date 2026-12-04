import crypto from "node:crypto";
import type { SumUpBridgeStatePayload, SumUpCheckout } from "@/types/shop/sumup";
import { TEST_JWT_SECRET } from "../setup/testEnv";
import { TEST_PERSONAS } from "./testPersonas";

export function createMockSumUpCheckout(overrides: Partial<SumUpCheckout> = {}): SumUpCheckout {
  return {
    id: "test-checkout-id",
    status: "PENDING",
    amount: 12.5,
    currency: "EUR",
    checkout_reference: "TEST-ORDER-1",
    transactions: [],
    ...overrides,
  };
}

export function createMockSumUpWebhookPayload(
  overrides: Partial<{ event_type: string; id: string }> = {}
): { event_type: string; id: string } {
  return { event_type: "CHECKOUT_STATUS_CHANGED", id: "test-checkout-id", ...overrides };
}

export function createMockSumUpBridgeState(
  overrides: Partial<SumUpBridgeStatePayload> = {}
): SumUpBridgeStatePayload {
  return {
    jobId: "TEST-ORDER-1-abcd1234",
    orderNumber: "TEST-ORDER-1",
    orderNumbers: ["TEST-ORDER-1"],
    amountCents: 1250,
    userId: TEST_PERSONAS.collaborator.istid,
    shiftId: null,
    mode: "direct",
    returnPath: "/pt/shop/pos",
    exp: Date.now() + 15 * 60 * 1000,
    ...overrides,
  };
}

export function signMockSumUpBridgeState(
  state: SumUpBridgeStatePayload,
  secret = TEST_JWT_SECRET
): string {
  const data = Buffer.from(JSON.stringify(state), "utf8").toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  return `${data}.${signature}`;
}
