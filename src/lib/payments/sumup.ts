import { NextResponse } from "next/server";
import SumUp from "@sumup/sdk";
import type {
  ApplePayPaymentToken,
  SumUpCheckout,
  VerifyAndSettleSumUpOptions,
  VerifyAndSettleSumUpResult,
} from "@/types/shop/sumup";
import { getOrderByNumber } from "@/lib/db/repositories/shop.repository";
import { finalizePaidOrder, finalizePaidOrders } from "@/lib/shop/orders";
import { getCheckoutSession } from "@/lib/redis/sessions";
import { getRedisClient } from "@/lib/redis/client";
import { paymentOutcomesCounter } from "@/lib/telemetry/meters";
import type { SumUpReaderCachedTx } from "@/types/redis";
import { isSettledOrderStatus } from "@/utils/shop/orderStatusUtils";

const SUMUP_READER_TX_PREFIX = "sumup:reader:tx:";

export async function saveSumUpReaderTx(
  clientTransactionId: string,
  data: SumUpReaderCachedTx,
  ttlSeconds = 600
): Promise<void> {
  const redis = getRedisClient();
  await redis.set(
    `${SUMUP_READER_TX_PREFIX}${clientTransactionId}`,
    JSON.stringify(data),
    "EX",
    ttlSeconds
  );
}

export async function getSumUpReaderTx(
  clientTransactionId: string
): Promise<SumUpReaderCachedTx | null> {
  const redis = getRedisClient();
  const raw = await redis.get(`${SUMUP_READER_TX_PREFIX}${clientTransactionId}`);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SumUpReaderCachedTx;
  } catch {
    return null;
  }
}

export class SumUpAuthError extends Error {
  constructor(message = "SumUp API key is invalid or expired") {
    super(message);
    this.name = "SumUpAuthError";
  }
}

const globalForSumUp = globalThis as unknown as {
  sumupClient: SumUp | undefined;
};

/**
 * Validates SumUp environment variables
 */
export function validateSumUpCredentials(): NextResponse | null {
  const apiKey = process.env.SUMUP_API_KEY;
  const merchantCode = process.env.SUMUP_MERCHANT_CODE;

  if (!apiKey || !merchantCode) {
    console.error("Missing SUMUP_API_KEY or SUMUP_MERCHANT_CODE");
    return sumupErrorResponse("Payment service misconfigured", 500);
  }

  return null;
}

/**
 * Returns a SumUp client singleton on globalThis
 */
function getSumUpClient(): SumUp {
  if (!globalForSumUp.sumupClient) {
    const apiKey = process.env.SUMUP_API_KEY;
    if (!apiKey) throw new Error("SUMUP_API_KEY is missing");
    globalForSumUp.sumupClient = new SumUp({ apiKey });
  }
  return globalForSumUp.sumupClient;
}

/**
 * Runs an operation using the SumUp client singleton, returns SumUpAuthError
 */
export async function withSumUp<T>(fn: (_client: SumUp) => Promise<T>): Promise<T> {
  const client = getSumUpClient();
  try {
    return await fn(client);
  } catch (error) {
    const status = getErrorStatus(error);
    if (status === 401 || status === 403)
      throw new SumUpAuthError("SumUp API key is invalid or expired");
    throw error;
  }
}

/**
 * Extracts HTTP status code from a SumUp API error object
 */
export function getErrorStatus(err: unknown): number {
  if (!err || typeof err !== "object") return 500;
  const e = err as Record<string, unknown>;
  if (typeof e.status === "number") return e.status;

  const response = e.response as Record<string, unknown> | undefined;
  if (response && typeof response.status === "number") {
    return response.status;
  }

  return 500;
}

export function sumupErrorResponse(
  errOrMessage: unknown,
  status?: number,
  details?: Record<string, unknown>
): NextResponse {
  if (errOrMessage instanceof SumUpAuthError) {
    return NextResponse.json(
      {
        error: errOrMessage.message,
        status: 502,
        ...(details ? { details } : {}),
      },
      { status: 502 }
    );
  }

  const resolvedStatus =
    status ?? (typeof errOrMessage === "string" ? 400 : getErrorStatus(errOrMessage));
  const error =
    typeof errOrMessage === "string"
      ? errOrMessage
      : errOrMessage instanceof Error
        ? errOrMessage.message
        : "SumUp request failed";

  return NextResponse.json(
    { error, status: resolvedStatus, ...(details ? { details } : {}) },
    { status: resolvedStatus }
  );
}

/**
 * Formats an error object for logging/display
 */
export function formatSumUpError(err: unknown): string {
  if (!err) return "Unknown error";

  if (typeof err === "string") return err;

  if (err instanceof Error) return err.message;

  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}

/**
 * Checks transaction status for a SumUp card reader checkout by client_transaction_id.
 */
export async function getReaderTransactionStatus(clientTransactionId: string) {
  const merchantCode = process.env.SUMUP_MERCHANT_CODE;
  if (!merchantCode) throw new Error("SUMUP_MERCHANT_CODE is not configured.");

  return withSumUp((client) =>
    client.transactions.get(merchantCode, {
      client_transaction_id: clientTransactionId,
    })
  );
}

type SumUpCheckOutcome =
  | { kind: "paid"; transactionCode?: string }
  | { kind: "pending"; status: string }
  | { kind: "failed"; status: "FAILED" | "EXPIRED"; transactionCode?: string }
  | { kind: "error"; error: string; statusCode: number };

async function authorizeAndCheckSumUpCheckout(params: {
  checkoutId: string;
  orderNumber: string;
  expectedAmount: number;
  expectedReference?: string | null;
  applePayToken?: ApplePayPaymentToken;
}): Promise<SumUpCheckOutcome> {
  const { checkoutId, orderNumber, expectedAmount, expectedReference, applePayToken } = params;

  if (applePayToken) {
    try {
      await withSumUp((client) =>
        client.checkouts.process(encodeURIComponent(checkoutId), {
          payment_type: "apple_pay",
          apple_pay: { token: applePayToken },
        })
      );
    } catch (err) {
      return {
        kind: "error",
        error: "Apple Pay processing failed",
        statusCode: getErrorStatus(err),
      };
    }
  }

  let checkout: SumUpCheckout;
  try {
    checkout = await withSumUp((client) => client.checkouts.get(checkoutId));
  } catch (err) {
    return {
      kind: "error",
      error: err instanceof Error ? err.message : "Failed to retrieve SumUp checkout",
      statusCode: getErrorStatus(err),
    };
  }

  if (checkout.id && String(checkout.id) !== checkoutId)
    return { kind: "error", error: "Checkout id mismatch", statusCode: 400 };

  if (checkout.currency && checkout.currency.toUpperCase() !== "EUR")
    return {
      kind: "error",
      error: "Payment currency mismatch",
      statusCode: 400,
    };

  const expectedAmountCents = Math.round(expectedAmount * 100);
  const actualAmountCents = Math.round(Number(checkout.amount) * 100);
  if (actualAmountCents !== expectedAmountCents)
    return { kind: "error", error: "Payment amount mismatch", statusCode: 400 };

  if (expectedReference && expectedReference !== checkoutId)
    return {
      kind: "error",
      error: "Payment session does not match order",
      statusCode: 400,
    };

  const checkoutRef = String(checkout.checkout_reference ?? "").trim();
  if (!checkoutRef || (checkoutRef !== orderNumber && !checkoutRef.startsWith(`${orderNumber}-`)))
    return {
      kind: "error",
      error: "Payment session does not match order",
      statusCode: 400,
    };

  const status = String(checkout.status ?? "")
    .trim()
    .toUpperCase();

  if (status === "FAILED" || status === "EXPIRED")
    return {
      kind: "failed",
      status,
      transactionCode: checkout.transaction_code,
    };

  if (status === "PAID") return { kind: "paid", transactionCode: checkout.transaction_code };

  return { kind: "pending", status };
}

export async function verifyAndSettleSumUpCheckout({
  orderNumber,
  checkoutId,
  applePayToken,
  verifiedBy,
  userIstid,
}: VerifyAndSettleSumUpOptions): Promise<VerifyAndSettleSumUpResult> {
  const session = await getCheckoutSession(orderNumber);
  const order = session ? null : await getOrderByNumber(orderNumber);
  const target = session ?? order;

  if (!target) return { success: false, error: "Order not found", statusCode: 404 };

  if (target.user_istid && userIstid && target.user_istid !== userIstid)
    return { success: false, error: "Not order owner", statusCode: 403 };

  if (order && isSettledOrderStatus(order.status))
    return {
      success: true,
      status: "PAID",
      reference: order.payment_reference ?? checkoutId,
      alreadyProcessed: true,
      orderNumber: order.order_number,
    };

  const outcome = await authorizeAndCheckSumUpCheckout({
    checkoutId,
    orderNumber: target.order_number,
    expectedAmount: Number(target.total_amount),
    expectedReference: session ? session.reference : order!.payment_reference,
    applePayToken,
  });

  if (outcome.kind === "error") {
    paymentOutcomesCounter.add(1, { provider: "sumup", outcome: "error" });
    return {
      success: false,
      error: outcome.error,
      statusCode: outcome.statusCode,
    };
  }

  if (outcome.kind === "failed") {
    paymentOutcomesCounter.add(1, { provider: "sumup", outcome: "failed" });
    return {
      success: false,
      status: outcome.status,
      transactionCode: outcome.transactionCode,
    };
  }

  if (outcome.kind === "pending") {
    paymentOutcomesCounter.add(1, { provider: "sumup", outcome: "pending" });
    return { success: true, status: outcome.status, pending: true };
  }

  const reference = String(outcome.transactionCode || checkoutId).trim();
  const result = await finalizePaidOrder({
    orderNumber: target.order_number,
    paymentReference: reference,
    receivedBy: null,
    verifiedBy,
    paymentMethod: applePayToken ? "apple-pay" : (target.payment_method ?? "sumup"),
  });

  if (!result.success) {
    paymentOutcomesCounter.add(1, { provider: "sumup", outcome: "error" });
    return {
      success: false,
      error: result.error,
      statusCode: result.statusCode,
    };
  }

  paymentOutcomesCounter.add(1, { provider: "sumup", outcome: "paid" });

  return {
    success: true,
    status: "PAID",
    reference,
    alreadyProcessed: result.alreadyProcessed ?? false,
    orderNumber: target.order_number,
  };
}

export async function verifyAndSettleSumUpReaderTx({
  clientTransactionId,
  orderNumber,
  operatorIstid,
  verifiedBy,
}: {
  clientTransactionId: string;
  orderNumber?: string | null;
  operatorIstid?: string | null;
  verifiedBy: string;
}) {
  const cachedTx = await getSumUpReaderTx(clientTransactionId);
  const tx = await getReaderTransactionStatus(clientTransactionId).catch(() => null);
  if (!tx)
    return {
      status: "error" as const,
      error: "Failed to verify transaction with SumUp",
      statusCode: 502,
    };

  const txStatus = String(tx.status || tx.simple_status || "PENDING").toUpperCase();
  const txId = tx.transaction_code || tx.id || clientTransactionId;

  if (txStatus === "FAILED" || txStatus === "CANCELLED")
    return { status: "failed" as const, id: txId };

  if (txStatus !== "SUCCESSFUL" && txStatus !== "PAID") return { status: "pending" as const };

  const orderNumbers = cachedTx?.orderNumbers?.length
    ? cachedTx.orderNumbers
    : orderNumber
      ? [orderNumber]
      : [];

  if (
    (tx.currency && tx.currency.toUpperCase() !== "EUR") ||
    (cachedTx?.expectedAmountCents !== undefined &&
      tx.amount != null &&
      Math.round(Number(tx.amount) * 100) !== cachedTx.expectedAmountCents) ||
    orderNumbers.length === 0
  ) {
    return { status: "error" as const, error: "Payment validation mismatch", statusCode: 400 };
  }

  const settled = await finalizePaidOrders({
    orderNumbers,
    paymentReference: txId,
    receivedBy: cachedTx?.operatorIstid ?? operatorIstid ?? null,
    verifiedBy,
    paymentMethod: "sumup-tpa",
    shiftId: cachedTx?.shiftId ?? null,
  });
  if (!settled.success)
    return { status: "error" as const, error: settled.error, statusCode: settled.statusCode };

  return {
    status: "paid" as const,
    id: txId,
    orderNumber: settled.orders[0]?.order_number || orderNumbers[0],
    transaction: tx,
  };
}
