import { NextRequest, NextResponse } from "next/server";
import {
  validateSumUpCredentials,
  sumupErrorResponse,
  getSumUpReaderTx,
  verifyAndSettleSumUpReaderTx,
} from "@/lib/payments/sumup";
import { paymentBroadcaster } from "@/lib/payments/broadcaster";
import type { SumUpReaderCallbackPayload } from "@/types/shop/sumup";

function emitReaderStatus(
  status: "PAID" | "FAILED",
  orderNumber: string,
  clientTransactionId: string
) {
  const payload = { status, orderNumber, clientTransactionId };
  paymentBroadcaster.emitPaymentUpdate(clientTransactionId, payload);
  paymentBroadcaster.emitPaymentUpdate(orderNumber, payload);
}

export async function POST(req: NextRequest) {
  const credentialError = validateSumUpCredentials();
  if (credentialError) return credentialError;

  let body: SumUpReaderCallbackPayload;
  try {
    body = (await req.json()) as SumUpReaderCallbackPayload;
  } catch {
    return sumupErrorResponse("Invalid payload", 400);
  }

  const clientTransactionId = body?.payload?.client_transaction_id?.trim() || "";
  if (!clientTransactionId) return sumupErrorResponse("Missing client_transaction_id", 400);

  const status = String(body?.payload?.status || body?.event_type || "")
    .trim()
    .toLowerCase();

  try {
    const cachedTx = await getSumUpReaderTx(clientTransactionId);
    if (!cachedTx || cachedTx.orderNumbers.length === 0)
      return sumupErrorResponse("Transaction not found", 404);

    const primaryOrderNumber = cachedTx.orderNumbers[0];

    if (status === "successful") {
      const outcome = await verifyAndSettleSumUpReaderTx({
        clientTransactionId,
        verifiedBy: "sumup-reader-webhook",
      });
      if (outcome.status === "error") return sumupErrorResponse(outcome.error, outcome.statusCode);
      if (outcome.status !== "paid")
        return sumupErrorResponse("Payment transaction is not successful", 400);

      emitReaderStatus("PAID", primaryOrderNumber, clientTransactionId);
    } else if (status === "failed" || status === "cancelled") {
      emitReaderStatus("FAILED", primaryOrderNumber, clientTransactionId);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Reader callback processing error", error);
    return sumupErrorResponse("Failed to process callback", 500);
  }
}
