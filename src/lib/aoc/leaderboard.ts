// Advent of Code event settings, shared by every AoC-related file.
// Only import this file from server code: it reads the AoC view key and join code.
import type { DayProgress, LeaderboardData, Member } from "@/types/adventOfCode";
import type { Activity } from "@/types/events";
import { getLeaderboardFromDb, syncLeaderboardToDb } from "@/lib/db/repositories/aoc.repository";
import { getActivitiesEvents } from "@/lib/db/repositories/event.repository";
import { getRedisClient } from "@/lib/redis/client";

export const DEFAULT_DAYS = 12;

export function getCurrentAocYear(): number {
  return new Date().getFullYear();
}

const USER_AGENT = "github.com/neiist-dev/neiist-website (geral@neiist.pt)";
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

function readConfig(): { viewKey: string; leaderboardId: string } {
  const viewKey = process.env.AOC_VIEW_KEY?.trim();
  const joinCode = process.env.AOC_JOIN_CODE?.trim();
  const leaderboardId = joinCode?.split("-")[0]?.trim() || "";

  if (!viewKey) throw new AocError("config", "AOC_VIEW_KEY is not set");
  if (!leaderboardId || !/^\d+$/.test(leaderboardId))
    throw new AocError(
      "config",
      "AOC_JOIN_CODE is missing or does not start with a numeric leaderboard id"
    );

  return { viewKey, leaderboardId };
}

// Returns the raw JSON from AoC.
export async function fetchRawLeaderboard(
  config = readConfig(),
  year = getCurrentAocYear()
): Promise<unknown> {
  const { viewKey, leaderboardId } = config;

  const url = `https://adventofcode.com/${year}/leaderboard/private/view/${leaderboardId}.json?view_key=${encodeURIComponent(viewKey)}`;

  let response: Response;
  try {
    response = await fetch(url, {
      headers: { "user-agent": USER_AGENT },
      redirect: "manual", // an invalid/revoked view key answers with a redirect to login, not JSON
      cache: "no-store", // Redis is the only cache
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
  } catch (error) {
    throw new AocError("network", `Could not reach adventofcode.com: ${reason(error)}`);
  }

  if (!response.ok) {
    const isRedirect = response.status >= 300 && response.status < 400;
    const hint = isRedirect ? ", view key may be invalid or revoked" : "";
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
  if (typeof value !== "number" || !Number.isFinite(value))
    throw new AocError("parse", `Member ${memberKey} has an invalid "${field}"`);

  return value;
}

function parseYear(raw: Record<string, unknown>, fallbackYear = getCurrentAocYear()): number {
  const rawEvent = raw.event;
  const parsed = typeof rawEvent === "number" ? rawEvent : Number(rawEvent);
  return Number.isInteger(parsed) && parsed >= 2015 && parsed <= 2100 ? parsed : fallbackYear;
}

function parseNumDays(raw: Record<string, unknown>): number {
  const rawDays = raw.num_days;
  const parsed = typeof rawDays === "number" ? rawDays : Number(rawDays);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 25 ? parsed : DEFAULT_DAYS;
}

// Completed parts (0, 1 or 2) for each day; index 0 is day 1
function parseDays(levels: unknown, memberKey: string, numDays: number): DayProgress[] {
  // AoC may send an empty array instead of an empty object for members without stars
  const isEmpty =
    levels === undefined || levels === null || (Array.isArray(levels) && levels.length === 0);
  const dayLevels: unknown = isEmpty ? {} : levels;

  if (!isRecord(dayLevels))
    throw new AocError("parse", `Member ${memberKey} has an invalid "completion_day_level"`);

  return Array.from({ length: numDays }, (_, index): DayProgress => {
    const parts = dayLevels[String(index + 1)];
    if (!isRecord(parts)) return 0;

    const completed = (isRecord(parts["1"]) ? 1 : 0) + (isRecord(parts["2"]) ? 1 : 0);
    return completed as DayProgress;
  });
}

// Validates the raw AoC JSON and turns it into members sorted by score, then stars
export function parseLeaderboard(
  raw: unknown,
  fallbackYear = getCurrentAocYear()
): LeaderboardData {
  if (!isRecord(raw) || !isRecord(raw.members))
    throw new AocError("parse", 'AoC response has no "members" object');

  const year = parseYear(raw, fallbackYear);
  const numDays = parseNumDays(raw);

  const members = Object.entries(raw.members).map(([key, value]): Member => {
    if (!isRecord(value)) throw new AocError("parse", `Member ${key} is not an object`);

    const id = Number(value.id ?? key);
    if (!Number.isSafeInteger(id)) throw new AocError("parse", `Member ${key} has an invalid "id"`);

    const name = typeof value.name === "string" ? value.name.trim() : "";

    return {
      id,
      name: name || `anonymous #${id}`,
      score: readNumber(value, "local_score", key),
      stars: readNumber(value, "stars", key),
      days: parseDays(value.completion_day_level, key, numDays),
    };
  });

  members.sort((a, b) => b.score - a.score || b.stars - a.stars || a.id - b.id);

  return { year, numDays, members };
}

export interface LeaderboardCache {
  get(_key: string): Promise<string | null>;
  set(_key: string, _value: string, _mode: "EX", _seconds: number): Promise<unknown>;
}

export function cacheKey(leaderboardId: string, year = getCurrentAocYear()): string {
  return `aoc:${year}:${leaderboardId}`;
}

function isLeaderboardData(value: unknown): value is LeaderboardData {
  return (
    isRecord(value) &&
    typeof value.year === "number" &&
    typeof value.numDays === "number" &&
    Array.isArray(value.members) &&
    value.members.every(
      (m) =>
        isRecord(m) &&
        typeof m.id === "number" &&
        typeof m.name === "string" &&
        typeof m.score === "number" &&
        typeof m.stars === "number" &&
        Array.isArray(m.days) &&
        m.days.length === value.numDays
    )
  );
}

async function readCache(cache: LeaderboardCache, key: string): Promise<LeaderboardData | null> {
  let text: string | null;
  try {
    text = await cache.get(key);
  } catch (error) {
    console.warn("[aoc] Redis read failed, falling back:", reason(error));
    return null;
  }
  if (text === null) return null;

  try {
    const data: unknown = JSON.parse(text);
    return isLeaderboardData(data) ? data : null;
  } catch {
    return null;
  }
}

// Concurrent misses in this process share one AoC request
const inflight = new Map<string, Promise<LeaderboardData>>();

export async function loadLeaderboard(
  cache: LeaderboardCache,
  year = getCurrentAocYear(),
  fetchRaw?: () => Promise<unknown>
): Promise<LeaderboardData> {
  const config = readConfig();
  const { leaderboardId } = config;
  const key = cacheKey(leaderboardId, year);

  const cached = await readCache(cache, key);
  if (cached) return cached;

  const pending = inflight.get(key);
  if (pending) return pending;

  const request = (async (): Promise<LeaderboardData> => {
    try {
      const raw = await (fetchRaw ? fetchRaw() : fetchRawLeaderboard(config, year));
      const data = parseLeaderboard(raw, year);

      await Promise.allSettled([
        syncLeaderboardToDb(data.year, data.members).catch((err) =>
          console.error("[aoc] Postgres sync failed:", reason(err))
        ),
        cache
          .set(cacheKey(leaderboardId, data.year), JSON.stringify(data), "EX", CACHE_TTL_SECONDS)
          .catch((err) => console.warn("[aoc] Redis write failed:", reason(err))),
      ]);

      return data;
    } catch (error) {
      // Fallback to persisted Postgres standings if AoC is unreachable or errors
      try {
        const dbMembers = await getLeaderboardFromDb(year);
        if (dbMembers.length > 0) {
          const numDays = dbMembers[0]?.days.length || DEFAULT_DAYS;
          return { year, numDays, members: dbMembers };
        }
      } catch (dbErr) {
        console.error("[aoc] Postgres fallback failed:", reason(dbErr));
      }
      throw error;
    }
  })().finally(() => inflight.delete(key));

  inflight.set(key, request);
  return request;
}

export async function getLeaderboard(year = getCurrentAocYear()): Promise<LeaderboardData> {
  const cache = getRedisClient();
  return loadLeaderboard(cache, year);
}

export type AocSignupState = "coming_soon" | "closed" | "open";

export async function getActiveAocActivity(year: number): Promise<Activity | null> {
  const activities = await getActivitiesEvents(false);
  const aocActivities = activities
    .filter((a) => a.type === "Advent of Code" && new Date(a.start).getFullYear() === year)
    .sort((a, b) => new Date(b.start).getTime() - new Date(a.start).getTime());
  return aocActivities[0] ?? null;
}

export function getAocSignupState(activity: Activity | null): AocSignupState {
  if (!activity) return "coming_soon";
  if (!activity.signupEnabled || Boolean(activity.ticketProductId)) return "closed";
  const now = new Date();
  if (activity.signupDeadline && now > new Date(activity.signupDeadline)) return "closed";
  if (activity.end && now > new Date(activity.end)) return "closed";
  return "open";
}
