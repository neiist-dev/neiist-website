import { NextRequest, NextResponse } from "next/server";
import { verifyJWTWebCrypto } from "@/lib/security/jwt";
import { rateLimit } from "@/lib/security/rateLimitUtils";
import { getRateLimitRule } from "@/lib/security/rateLimitRules";
import { getClientIdentifier, matchBotUserAgent } from "@/lib/security/botAgents";
import { addSecurityHeaders } from "@/lib/security/securityHeaders";
import { botCounter, ratelimitCounter } from "@/lib/telemetry/meters";
import { resolveLocaleRoute } from "@/i18n/i18n-config";

const protectedRoutes = [
  "/profile",
  "/my-orders",
  "/my-tickets",
  "/shop/checkout",
  "/shop/pos",
  "/shop/manage",
  "/voting",
  "/orders",
  "/management",
  "/activities/manage",
  "/dinner",
];

const MARKDOWN_SITE = `# NEIIST — Núcleo Estudantil de Informática do IST

Associação de estudantes de Informática do Instituto Superior Técnico, Lisboa.

## Páginas Públicas

- [Início](https://neiist.tecnico.ulisboa.pt/)
- [Sobre Nós](https://neiist.tecnico.ulisboa.pt/about-us)
- [Atividades](https://neiist.tecnico.ulisboa.pt/activities)
- [Notícias](https://neiist.tecnico.ulisboa.pt/news)
- [Loja](https://neiist.tecnico.ulisboa.pt/shop)
- [Política de Privacidade](https://neiist.tecnico.ulisboa.pt/privacy)
- [Termos e Condições](https://neiist.tecnico.ulisboa.pt/terms)
`;

function normalizeApiRoute(pathname: string): string {
  return pathname.split("/").slice(0, 4).join("/") || "/api";
}

export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;

  const matchedBot = matchBotUserAgent(req);
  if (matchedBot) {
    botCounter.add(1, { bot: matchedBot });
    return new NextResponse("Forbidden", { status: 403 });
  }

  if (!path.startsWith("/api/") && (req.headers.get("accept") ?? "").includes("text/markdown")) {
    return new NextResponse(MARKDOWN_SITE, {
      status: 200,
      headers: { "Content-Type": "text/markdown; charset=utf-8", Vary: "Accept" },
    });
  }

  if (path.startsWith("/api/")) {
    const rule = getRateLimitRule(path, req.method);
    if (rule) {
      const sessionToken = req.cookies.get("session")?.value;
      const jwtUser = verifyJWTWebCrypto(sessionToken);
      const userKey = rule.useUser ? jwtUser?.istid : undefined;
      const identifier = getClientIdentifier(req, userKey);
      const route = normalizeApiRoute(path);
      const bucketKey = `${route}:${identifier}`;
      const result = rateLimit(bucketKey, rule.limit, rule.windowMs);

      ratelimitCounter.add(1, {
        route,
        outcome: result.success ? "allowed" : "blocked",
      });

      if (!result.success) {
        const retryAfter = Math.ceil((result.reset - Date.now()) / 1000);
        return new NextResponse(JSON.stringify({ error: "Too many requests" }), {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": String(retryAfter),
            "X-RateLimit-Limit": String(rule.limit),
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": String(result.reset),
          },
        });
      }
    }

    const response = NextResponse.next();
    addSecurityHeaders(response);
    return response;
  }

  const { locale, routePath, redirectResponse } = resolveLocaleRoute(req);
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || req.url;

  const sessionToken = req.cookies.get("session")?.value;
  const jwtUser = sessionToken ? verifyJWTWebCrypto(sessionToken) : null;
  const isAuthenticated = !!jwtUser;

  const isPrefetch =
    req.headers.get("purpose") === "prefetch" ||
    req.headers.get("x-purpose") === "prefetch" ||
    req.headers.has("next-router-prefetch");

  if (
    !isAuthenticated &&
    protectedRoutes.some((r) => routePath === r || routePath.startsWith(`${r}/`))
  ) {
    if (isPrefetch) return new NextResponse(null, { status: 204 });

    const returnUrl = `/${locale}${routePath}${req.nextUrl.search}`;
    const loginUrl = new URL("/api/auth/login", baseUrl);
    loginUrl.searchParams.set("returnUrl", returnUrl);
    const response = NextResponse.redirect(loginUrl);
    addSecurityHeaders(response);
    return response;
  }

  if (redirectResponse) {
    addSecurityHeaders(redirectResponse);
    return redirectResponse;
  }

  const response = NextResponse.next();
  addSecurityHeaders(response);
  return response;
}

export const config = {
  matcher: ["/((?!_next/|favicon\\.ico|static/|images/|image/|(?!api/).*\\..*$).*)"],
};
