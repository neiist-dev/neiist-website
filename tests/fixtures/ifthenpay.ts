import crypto from "node:crypto";
import {
  MBWAY_STATUS,
  type MbWayNotificationPayload,
  type MbWayPaymentRequest,
  type MbWayPaymentResponse,
  type MbWayStatusResponse,
} from "@/types/shop/ifthenpay";

const REQUEST_ID = "test-mbway-request-id";
const CREATED_AT = "2030-01-15 18:00:00";

export function createMockMbWayRequest(
  overrides: Partial<MbWayPaymentRequest> = {}
): MbWayPaymentRequest {
  return {
    mbWayKey: process.env.IFTHENPAY_MBWAY_KEY ?? "",
    orderId: "TEST-ORDER-1",
    amount: "12.50",
    mobileNumber: "351#912345678",
    ...overrides,
  };
}

export function createMockMbWayResponse(
  overrides: Partial<MbWayPaymentResponse> = {}
): MbWayPaymentResponse {
  return {
    Amount: 12.5,
    Message: "Pending",
    orderId: "TEST-ORDER-1",
    RequestId: REQUEST_ID,
    Status: MBWAY_STATUS.INIT_SUCCESS,
    ...overrides,
  };
}

export function createMockMbWayStatus(
  overrides: Partial<MbWayStatusResponse> = {}
): MbWayStatusResponse {
  return {
    CreatedAt: CREATED_AT,
    Message: "Success",
    RequestId: REQUEST_ID,
    Status: MBWAY_STATUS.PAID,
    UpdateAt: CREATED_AT,
    ...overrides,
  };
}

export function createMockMbWayWebhookPayload(
  overrides: Partial<MbWayNotificationPayload> = {}
): MbWayNotificationPayload {
  return {
    RequestId: REQUEST_ID,
    CreatedAt: CREATED_AT,
    UpdateAt: CREATED_AT,
    Status: MBWAY_STATUS.PAID,
    Message: "Success",
    ...overrides,
  };
}

export function signMockMbWayWebhook(
  params: { orderId: string; amount: string; RequestId: string },
  mbWayKey = process.env.IFTHENPAY_MBWAY_KEY ?? ""
): string {
  return crypto
    .createHmac("sha256", mbWayKey)
    .update(`${params.orderId}${params.amount}${params.RequestId}`)
    .digest("hex");
}
