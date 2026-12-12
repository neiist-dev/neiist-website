import { NextRequest } from "next/server";

export const BOT_USER_AGENTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "Claude-Web",
  "ClaudeBot",
  "anthropic-ai",
  "Google-Extended",
  "Google-CloudVertex",
  "PerplexityBot",
  "DuckAssistBot",
  "MistralAI-User",
  "LinerBot",
  "QualifiedBot",
  "ICC-Crawler",
  "CCBot",
  "cohere-ai",
  "Amazonbot",
  "AhrefsBot",
  "AhrefsSiteAudit",
  "Bytespider",
  "Diffbot",
  "PetalBot",
  "YandexBot",
  "Applebot-Extended",
  "Meta-ExternalAgent",
  "facebookexternalhit",
  "YouBot",
];

export function matchBotUserAgent(request: NextRequest): string | null {
  const ua = request.headers.get("user-agent")?.toLowerCase() ?? "";
  return BOT_USER_AGENTS.find((bot) => ua.includes(bot.toLowerCase())) ?? null;
}

export function isBot(request: NextRequest): boolean {
  return matchBotUserAgent(request) !== null;
}

const HEXTET = /^[0-9a-f]{1,4}$/i;

function expandIpv6(ip: string): string[] | null {
  const halves = ip.split("::");
  if (halves.length > 2) return null;

  const [left, right = []] = halves.map((h) => (h ? h.split(":") : []));
  const fill = halves.length === 2 ? 8 - left.length - right.length : 0;
  if (halves.length === 2 && fill < 1) return null;

  const groups = [...left, ...Array<string>(fill).fill("0"), ...right];
  return groups.length === 8 && groups.every((g) => HEXTET.test(g))
    ? groups.map((g) => g.padStart(4, "0").toLowerCase())
    : null;
}

export function normalizeIp(ip: string): string {
  const clean = ip
    .trim()
    .replace(/^\[|](:\d+)?$/g, "")
    .split("%")[0];

  // IPv4, optionally with port or ::ffff: mapping
  const v4 = clean.match(/^(?:::ffff:)?(\d{1,3}(?:\.\d{1,3}){3})(?::\d+)?$/i);
  if (v4) return v4[1];

  // IPv6 -> /64 network
  const hextets = expandIpv6(clean);
  return hextets ? `${hextets.slice(0, 4).join(":")}::/64` : clean;
}

export function getClientIp(request: NextRequest): string {
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) return normalizeIp(cfIp);

  const realIp = request.headers.get("x-real-ip");
  if (realIp) return normalizeIp(realIp);

  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const client = xff.split(",")[0]?.trim();
    if (client) return normalizeIp(client);
  }

  return "unknown";
}

export function getClientIdentifier(request: NextRequest, userIdentifier?: string | null): string {
  if (userIdentifier) return `user:${userIdentifier.trim()}`;

  const ip = getClientIp(request);

  if (ip === "unknown" || ip === "127.0.0.1" || ip === "::1" || ip.startsWith("::/64")) {
    const sessionCookie = request.cookies.get("session")?.value;
    if (sessionCookie) return `cookie:${sessionCookie.slice(-16)}`;
    const ua = request.headers.get("user-agent")?.slice(0, 48) ?? "";
    const lang = request.headers.get("accept-language")?.split(",")[0]?.slice(0, 10) ?? "";
    return `fallback:${ua}#${lang}`;
  }

  return ip;
}
