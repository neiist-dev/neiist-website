import { NextRequest, NextResponse } from "next/server";
import { validateSumUpCredentials, sumupErrorResponse, withSumUp } from "@/lib/payments/sumup";
import { getAuthenticatedUser } from "@/lib/auth";

type ApplePaySessionRequestBody = {
  checkoutId?: string;
  validationUrl?: string;
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ApplePaySessionRequestBody;
    const { checkoutId, validationUrl } = body ?? {};

    if (!checkoutId || !validationUrl)
      return sumupErrorResponse("Missing checkoutId or validationUrl", 400);

    const url = URL.parse(validationUrl);
    if (
      !url ||
      url.protocol !== "https:" ||
      (url.hostname !== "apple.com" && !url.hostname.endsWith(".apple.com"))
    )
      return sumupErrorResponse("Invalid validationUrl", 400);

    const auth = await getAuthenticatedUser();
    if (!auth) return sumupErrorResponse("Not authenticated", 401);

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
