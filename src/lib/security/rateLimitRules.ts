export interface RateLimitRule {
  limit: number;
  windowMs: number;
  useUser?: boolean;
}

const MIN = 60_000;

export function getRateLimitRule(pathname: string, method?: string): RateLimitRule | null {
  if (process.env.NODE_ENV === "development") return null;

  if (pathname === "/api/auth/login") return { limit: 60, windowMs: MIN };

  if (pathname === "/api/auth/callback") return { limit: 20, windowMs: MIN };

  if (pathname.startsWith("/api/user/verify-email/")) return { limit: 5, windowMs: 15 * MIN };

  if (pathname.startsWith("/api/admin/")) return { limit: 30, windowMs: MIN, useUser: true };

  if (
    (!method || method.toUpperCase() === "GET") &&
    (pathname.startsWith("/api/user/photo/") ||
      pathname.startsWith("/api/shop/photo/") ||
      pathname.startsWith("/api/voting/photo/"))
  )
    return null;

  if (pathname === "/api/voting/sync") return { limit: 60, windowMs: MIN, useUser: true };

  if (pathname === "/api/health/ready") return { limit: 30, windowMs: MIN };

  if (pathname.startsWith("/api/")) return { limit: 60, windowMs: MIN };

  return null;
}
