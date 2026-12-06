import { NextRequest, NextResponse } from "next/server";
import {
  validateSumUpCredentials,
  withSumUp,
  sumupErrorResponse,
  getSumUpReaderTx,
} from "@/lib/payments/sumup";
import { paymentBroadcaster } from "@/lib/payments/broadcaster";
import type { SumUpReaderCallbackPayload } from "@/types/shop/sumup";
import { finalizePaidOrders } from "@/lib/shop/orders";

const SUMUP_MERCHANT_CODE = process.env.SUMUP_MERCHANT_CODE;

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
      let paymentReference = clientTransactionId;
      try {
        const transaction = await withSumUp((client) =>
          client.transactions.get(SUMUP_MERCHANT_CODE!, {
            client_transaction_id: clientTransactionId,
          })
        );
        if (transaction?.status !== "SUCCESSFUL")
          return sumupErrorResponse("Payment transaction is not successful", 400);
        if (transaction?.transaction_code) paymentReference = transaction.transaction_code;
      } catch (error) {
        console.error("Reader callback could not verify transaction with SumUp", error);
        return sumupErrorResponse("Failed to verify transaction with SumUp", 502);
      }

      const result = await finalizePaidOrders({
        orderNumbers: cachedTx.orderNumbers,
        paymentReference,
        receivedBy: cachedTx.operatorIstid ?? null,
        verifiedBy: "sumup-reader-webhook",
        paymentMethod: "sumup-tpa",
        shiftId: cachedTx.shiftId ?? null,
      });
      if (!result.success) return sumupErrorResponse(result.error, result.statusCode);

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
