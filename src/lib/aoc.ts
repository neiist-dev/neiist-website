// Advent of Code event settings, shared by every AoC-related file.
// Only import this file from server code: it reads the AoC session cookie.
import type { DayProgress, Member } from "@/types/adventOfCode";

export const YEAR = 2026;
export const DAYS = 12;

// TODO(confirm): repo URL and contact email. AoC asks automated clients to identify themselves.
const USER_AGENT = "NEIIST Webapp (geral@neiist.pt)";
const FETCH_TIMEOUT_MS = 10_000;
// AoC asks for at most one request every 15 minutes
export const CACHE_TTL_SECONDS = 900;

export type AocErrorKind = "config" | "network" | "http" | "parse" | "cache";

export class AocError extends Error {
  readonly kind: AocErrorKind;

  constructor(kind: AocErrorKind, message: string) {
    super(message);
    this.name = "AocError";
    this.kind = kind;
  }
}

function reason(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function readConfig(): { session: string; leaderboardId: string } {
  const session = process.env.AOC_SESSION?.trim();
  const leaderboardId = process.env.AOC_LEADERBOARD_ID?.trim();

  if (!session) throw new AocError("config", "AOC_SESSION is not set");
  if (!leaderboardId || !/^\d+$/.test(leaderboardId)) {
    throw new AocError("config", "AOC_LEADERBOARD_ID is missing or is not a number");
  }
  return { session, leaderboardId };
}

// Returns the raw JSON from AoC.
export async function fetchRawLeaderboard(): Promise<unknown> {
  const { session, leaderboardId } = readConfig();

  const url = `https://adventofcode.com/${YEAR}/leaderboard/private/view/${leaderboardId}.json`;

  let response: Response;
  try {
    response = await fetch(url, {
      headers: { cookie: `session=${session}`, "user-agent": USER_AGENT },
      redirect: "manual", // an expired session answers with a redirect to login, not JSON
      cache: "no-store", // Redis is the only cache
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
  } catch (error) {
    throw new AocError("network", `Could not reach adventofcode.com: ${reason(error)}`);
  }

  if (!response.ok) {
    const isRedirect = response.status >= 300 && response.status < 400;
    const hint = isRedirect ? ", session cookie probably expired" : "";
    throw new AocError("http", `AoC responded ${response.status}${hint}`);
  }

  try {
    return await response.json();
  } catch {
    throw new AocError("parse", "AoC response was not valid JSON");
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readNumber(source: Record<string, unknown>, field: string, memberKey: string): number {
  const value = source[field];
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new AocError("parse", `Member ${memberKey} has an invalid "${field}"`);
  }
  return value;
}

// Completed parts (0, 1 or 2) for each day; index 0 is day 1
function parseDays(levels: unknown, memberKey: string): DayProgress[] {
  // AoC may send an empty array instead of an empty object for members without stars
  const isEmpty =
    levels === undefined || levels === null || (Array.isArray(levels) && levels.length === 0);
  const dayLevels: unknown = isEmpty ? {} : levels;

  if (!isRecord(dayLevels)) {
    throw new AocError("parse", `Member ${memberKey} has an invalid "completion_day_level"`);
  }

  return Array.from({ length: DAYS }, (_, index): DayProgress => {
    const parts = dayLevels[String(index + 1)];
    if (!isRecord(parts)) return 0;

    const completed = (isRecord(parts["1"]) ? 1 : 0) + (isRecord(parts["2"]) ? 1 : 0);
    return completed as DayProgress;
  });
}

// Validates the raw AoC JSON and turns it into members sorted by score, then stars
export function parseLeaderboard(raw: unknown): Member[] {
  const rawMembers = isRecord(raw) ? raw.members : undefined;
  if (!isRecord(rawMembers)) {
    throw new AocError("parse", 'AoC response has no "members" object');
  }

  const members = Object.entries(rawMembers).map(([key, value]): Member => {
    if (!isRecord(value)) throw new AocError("parse", `Member ${key} is not an object`);

    const id = Number(value.id ?? key);
    if (!Number.isSafeInteger(id)) {
      throw new AocError("parse", `Member ${key} has an invalid "id"`);
    }

    const name = typeof value.name === "string" ? value.name.trim() : "";

    return {
      id,
      name: name || `anonymous #${id}`,
      score: readNumber(value, "local_score", key),
      stars: readNumber(value, "stars", key),
      days: parseDays(value.completion_day_level, key),
    };
  });

  return members.sort((a, b) => b.score - a.score || b.stars - a.stars || a.id - b.id);
}

// ---------------------------------------------------------------------------
// Redis cache
// ---------------------------------------------------------------------------

// The two Redis commands we use; the ioredis client fits this, and tests pass a fake
export interface LeaderboardCache {
  get(_key: string): Promise<string | null>;
  set(_key: string, _value: string, _mode: "EX", _seconds: number): Promise<unknown>;
}

export function cacheKey(leaderboardId: string): string {
  return `aoc:${YEAR}:${leaderboardId}`;
}

function isMemberList(value: unknown): value is Member[] {
  return (
    Array.isArray(value) &&
    value.every(
      (m) =>
        isRecord(m) &&
        typeof m.id === "number" &&
        typeof m.name === "string" &&
        typeof m.score === "number" &&
        typeof m.stars === "number" &&
        Array.isArray(m.days) &&
        m.days.length === DAYS
    )
  );
}

// null = miss. A corrupt or outdated value also counts as a miss, so it gets replaced.
async function readCache(cache: LeaderboardCache, key: string): Promise<Member[] | null> {
  let text: string | null;
  try {
    text = await cache.get(key);
  } catch (error) {
    throw new AocError("cache", `Could not read from Redis: ${reason(error)}`);
  }
  if (text === null) return null;

  try {
    const data: unknown = JSON.parse(text);
    return isMemberList(data) ? data : null;
  } catch {
    return null;
  }
}

// Concurrent misses in this process share one AoC request
const inflight = new Map<string, Promise<Member[]>>();

// Cache first; on a miss, fetch + parse + store for CACHE_TTL_SECONDS.
// Nothing is stored when AoC fails, and there is no stale fallback.
export async function loadLeaderboard(
  cache: LeaderboardCache,
  fetchRaw: () => Promise<unknown> = fetchRawLeaderboard
): Promise<Member[]> {
  const { leaderboardId } = readConfig();
  const key = cacheKey(leaderboardId);

  const cached = await readCache(cache, key);
  if (cached) return cached;

  const pending = inflight.get(key);
  if (pending) return pending;

  const request = (async () => {
    const members = parseLeaderboard(await fetchRaw());
    try {
      await cache.set(key, JSON.stringify(members), "EX", CACHE_TTL_SECONDS);
    } catch (error) {
      throw new AocError("cache", `Could not write to Redis: ${reason(error)}`);
    }
    return members;
  })().finally(() => inflight.delete(key));

  inflight.set(key, request);
  return request;
}

export async function getLeaderboard(): Promise<Member[]> {
  readConfig(); // config problems are reported before Redis ones

  let cache: LeaderboardCache;
  try {
    // Loaded lazily so the tests, which pass a fake cache, never need ioredis or the "@/" alias
    const { getRedis } = await import("@/lib/redis");
    cache = getRedis();
  } catch (error) {
    throw new AocError("cache", `Redis is not available: ${reason(error)}`);
  }
  return loadLeaderboard(cache);
}
