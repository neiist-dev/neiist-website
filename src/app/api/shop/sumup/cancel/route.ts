import { NextRequest, NextResponse } from "next/server";
import { validateSumUpCredentials, withSumUp, sumupErrorResponse } from "@/lib/payments/sumup";
import {
  getCheckoutSession,
  getRemainingSessionSeconds,
  saveCheckoutSession,
} from "@/lib/redis/sessions";
import { getAuthenticatedUser } from "@/lib/auth";
import { handleApiError } from "@/utils/apiErrorUtils";

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthenticatedUser();
    if (!auth) return sumupErrorResponse("Not authenticated", 401);

    const credentialError = validateSumUpCredentials();
    if (credentialError) return credentialError;

    const body = (await req.json().catch(() => ({}))) as {
      checkoutId?: string;
      orderNumber?: string;
    };
    const checkoutId = typeof body.checkoutId === "string" ? body.checkoutId.trim() : "";
    const orderNumber = typeof body.orderNumber === "string" ? body.orderNumber.trim() : "";

    if (!checkoutId) return sumupErrorResponse("Missing checkoutId", 400);
    if (!orderNumber) return sumupErrorResponse("Missing orderNumber", 400);

    const session = await getCheckoutSession(orderNumber);
    if (!session) return sumupErrorResponse("Checkout session not found", 404);

    if (session.user_istid && session.user_istid !== auth.user.istid)
      return sumupErrorResponse("Not order owner", 403);

    if (session.reference !== checkoutId)
      return sumupErrorResponse("Checkout does not match order", 400);

    const remaining = getRemainingSessionSeconds(session);
    if (remaining > 0) await saveCheckoutSession({ ...session, reference: undefined }, remaining);

    try {
      await withSumUp((client) => client.checkouts.deactivate(checkoutId));
    } catch {
      // If already expired or deactivated on SumUp, consider it safely cancelled
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
