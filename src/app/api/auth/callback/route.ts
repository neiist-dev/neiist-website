import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { cookies } from "next/headers";
import { FenixOAuthTokenResponse } from "@/types/fenix";
import { getSafeReturnUrl } from "@/lib/security/urlUtils";
import { syncFenixUserAndCreateSession, setSessionCookie } from "@/lib/security/authSession";

export async function GET(req: NextRequest) {
  const authCode = req.nextUrl.searchParams.get("code");
  const returnedState = req.nextUrl.searchParams.get("state");
  const cookieStore = await cookies();
  const expectedState = cookieStore.get("fenix_oauth_state")?.value;
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

  const clearedStateCookie = { name: "fenix_oauth_state", value: "", path: "/", maxAge: 0 };
  const clearedRedirectCookie = { name: "post_login_redirect", value: "", path: "/", maxAge: 0 };

  const errorRedirect = () => {
    const res = NextResponse.redirect(new URL("/unauthorized", baseUrl));
    res.cookies.set(clearedStateCookie);
    res.cookies.set(clearedRedirectCookie);
    return res;
  };

  const stateBuf = returnedState ? Buffer.from(returnedState) : null;
  const expectedBuf = expectedState ? Buffer.from(expectedState) : null;
  if (
    !stateBuf ||
    !expectedBuf ||
    stateBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(stateBuf, expectedBuf)
  )
    return errorRedirect();

  if (!authCode) return errorRedirect();

  try {
    const body = new URLSearchParams({
      client_id: process.env.FENIX_CLIENT_ID!,
      client_secret: process.env.FENIX_CLIENT_SECRET!,
      redirect_uri: process.env.FENIX_REDIRECT_URI!,
      code: authCode,
      grant_type: "authorization_code",
    });

    const r = await fetch("https://fenix.tecnico.ulisboa.pt/oauth/access_token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });

    if (!r.ok) return errorRedirect();

    const data: FenixOAuthTokenResponse = await r.json();
    const { access_token } = data;

    if (!access_token) return errorRedirect();

    const sessionResult = await syncFenixUserAndCreateSession(access_token);
    if (!sessionResult) return errorRedirect();

    const postLogin = cookieStore.get("post_login_redirect")?.value;
    const safeDestination = getSafeReturnUrl(postLogin, "/");
    const redirectUrl = new URL(safeDestination, baseUrl);

    const response = NextResponse.redirect(redirectUrl);
    setSessionCookie(response, sessionResult.sessionToken);
    response.cookies.set(clearedStateCookie);
    response.cookies.set(clearedRedirectCookie);
    return response;
  } catch (error) {
    console.error("Error in Callback:", error);
    return errorRedirect();
  }
}
