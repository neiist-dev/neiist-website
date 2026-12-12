import { NextRequest, NextResponse } from "next/server";
import { validateSumUpCredentials, sumupErrorResponse, withSumUp } from "@/lib/payments/sumup";
import { getAuthenticatedUser } from "@/lib/auth";
import { getCheckoutSession } from "@/lib/redis/sessions";
import { canAccessCheckoutSession } from "@/lib/shop/checkout";

type ApplePaySessionRequestBody = {
  checkoutId?: string;
  validationUrl?: string;
  orderNumber?: string;
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ApplePaySessionRequestBody;
    const { checkoutId, validationUrl, orderNumber } = body ?? {};

    if (!checkoutId || !validationUrl || !orderNumber)
      return sumupErrorResponse("Missing checkoutId, validationUrl, or orderNumber", 400);

    const url = URL.parse(validationUrl);
    if (
      !url ||
      url.protocol !== "https:" ||
      (url.hostname !== "apple.com" && !url.hostname.endsWith(".apple.com"))
    )
      return sumupErrorResponse("Invalid validationUrl", 400);

    const auth = await getAuthenticatedUser();
    if (!auth) return sumupErrorResponse("Not authenticated", 401);

    const checkoutSession = await getCheckoutSession(orderNumber.trim());
    if (!checkoutSession) return sumupErrorResponse("Checkout session expired or not found", 410);

    if (
      !canAccessCheckoutSession(checkoutSession, auth.user) ||
      checkoutSession.reference !== checkoutId
    )
      return sumupErrorResponse("Forbidden", 403);

    const credentialError = validateSumUpCredentials();
    if (credentialError) return credentialError;

    const domain = new URL(process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000").hostname;
    const session = await withSumUp((client) =>
      client.checkouts.createApplePaySession(encodeURIComponent(checkoutId), {
        context: domain,
        target: validationUrl,
      })
    );
    return NextResponse.json(session);
  } catch (error) {
    return sumupErrorResponse(error);
  }
}
