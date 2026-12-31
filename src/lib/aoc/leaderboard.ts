// Advent of Code event settings, shared by every AoC-related file.
// Only import this file from server code: it reads the AoC view key and join code.
import type { DayProgress, Member } from "@/types/adventOfCode";
import { ActivityType, type AocActivity } from "@/types/events";
import { syncLeaderboardToDb } from "@/lib/db/repositories/aoc.repository";
import {
  getActivitiesEvents,
  getActivitiesEventsNoCache,
} from "@/lib/db/repositories/event.repository";
import { getRedisClient } from "@/lib/redis/client";
import { RELEASE_LOCK_LUA } from "@/lib/redis/scripts";
import { AOC_SYNC_LOCK_KEY } from "@/types/redis";

export const DEFAULT_DAYS = 12;

export function getCurrentAocYear(): number {
  return new Date().getFullYear();
}

const USER_AGENT = "github.com/neiist-dev/neiist-website (geral@neiist.pt)";
const FETCH_TIMEOUT_MS = 10_000;
// AoC asks for at most one request every 15 minutes
export const CACHE_TTL_SECONDS = 900;
const OFF_SEASON_CHECK_MS = 24 * 60 * 60 * 1000;

function reason(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function readConfig(): { viewKey: string; leaderboardId: string } | null {
  const viewKey = process.env.AOC_VIEW_KEY?.trim();
  const joinCode = process.env.AOC_JOIN_CODE?.trim();
  const leaderboardId = joinCode?.split("-")[0]?.trim() || "";

  if (!viewKey || !leaderboardId || !/^\d+$/.test(leaderboardId)) return null;
  return { viewKey, leaderboardId };
}

// Returns the raw JSON from AoC.
async function fetchRawLeaderboard(
  config: { viewKey: string; leaderboardId: string },
  year: number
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
    throw new Error(`Could not reach adventofcode.com: ${reason(error)}`, { cause: error });
  }

  if (!response.ok) {
    const isRedirect = response.status >= 300 && response.status < 400;
    const hint = isRedirect ? ", view key may be invalid or revoked" : "";
    throw new Error(`AoC responded ${response.status}${hint}`);
  }

  try {
    return await response.json();
  } catch (error) {
    throw new Error("AoC response was not valid JSON", { cause: error });
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readNumber(source: Record<string, unknown>, field: string, memberKey: string): number {
  const value = source[field];
  if (typeof value !== "number" || !Number.isFinite(value))
    throw new Error(`Member ${memberKey} has an invalid "${field}"`);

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
    throw new Error(`Member ${memberKey} has an invalid "completion_day_level"`);

  return Array.from({ length: numDays }, (_, index): DayProgress => {
    const parts = dayLevels[String(index + 1)];
    if (!isRecord(parts)) return 0;

    const completed = (isRecord(parts["1"]) ? 1 : 0) + (isRecord(parts["2"]) ? 1 : 0);
    return completed as DayProgress;
  });
}

// Validates the raw AoC JSON and turns it into members sorted by score, then stars
function parseLeaderboard(
  raw: unknown,
  fallbackYear = getCurrentAocYear()
): { year: number; members: Member[] } {
  if (!isRecord(raw) || !isRecord(raw.members))
    throw new Error('AoC response has no "members" object');

  const year = parseYear(raw, fallbackYear);
  const numDays = parseNumDays(raw);

  const members = Object.entries(raw.members).map(([key, value]): Member => {
    if (!isRecord(value)) throw new Error(`Member ${key} is not an object`);

    const id = Number(value.id ?? key);
    if (!Number.isSafeInteger(id)) throw new Error(`Member ${key} has an invalid "id"`);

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

  return { year, members };
}

function cacheKey(leaderboardId: string, year = getCurrentAocYear()): string {
  return `aoc:${year}:${leaderboardId}`;
}

export async function getAocSyncScheduleDelayMs(
  year = getCurrentAocYear()
): Promise<number | null> {
  const config = readConfig();
  if (!config) return null;
  if (!isAocEventOngoing(await getActiveAocActivity(year, true))) return OFF_SEASON_CHECK_MS;

  const ttl = await getRedisClient().ttl(cacheKey(config.leaderboardId, year));
  return ttl > 0 ? ttl * 1000 : 0;
}

export async function syncAocLeaderboard(year = getCurrentAocYear()): Promise<number | null> {
  const config = readConfig();
  if (!config) return null;
  if (!isAocEventOngoing(await getActiveAocActivity(year, true))) return OFF_SEASON_CHECK_MS;

  const redis = getRedisClient();
  const key = cacheKey(config.leaderboardId, year);
  const ttl = await redis.ttl(key);
  if (ttl > 0) return ttl * 1000;

  const lockId = `aoc-sync-${process.pid}-${Date.now()}`;
  const acquired = await redis.set(AOC_SYNC_LOCK_KEY, lockId, "EX", 60, "NX");
  if (!acquired) return 60_000;

  try {
    const raw = await fetchRawLeaderboard(config, year);
    const data = parseLeaderboard(raw, year);

    await redis.set(
      cacheKey(config.leaderboardId, data.year),
      new Date().toISOString(),
      "EX",
      CACHE_TTL_SECONDS
    );
    await syncLeaderboardToDb(data.year, data.members);
    console.warn(`[aoc] synced ${data.members.length} members for ${data.year}`);

    return CACHE_TTL_SECONDS * 1000;
  } finally {
    await redis.eval(RELEASE_LOCK_LUA, 1, AOC_SYNC_LOCK_KEY, lockId).catch(() => {});
  }
}

export type AocSignupState = "coming_soon" | "closed" | "open";

export async function getActiveAocActivity(
  year: number,
  noCache = false
): Promise<AocActivity | null> {
  const activities = noCache
    ? await getActivitiesEventsNoCache(false)
    : await getActivitiesEvents(false);
  const aocActivities = activities
    .filter(
      (activity): activity is AocActivity =>
        activity.type === ActivityType._ADVENT_OF_CODE &&
        new Date(activity.start).getFullYear() === year
    )
    .sort((a, b) => new Date(b.start).getTime() - new Date(a.start).getTime());
  return aocActivities[0] ?? null;
}

export function isAocEventOngoing(activity: AocActivity | null): boolean {
  if (!activity) return false;
  const now = new Date();
  return now >= new Date(activity.start) && (!activity.end || now <= new Date(activity.end));
}

export function getAocSignupState(activity: AocActivity | null): AocSignupState {
  if (!activity) return "coming_soon";
  if (!activity.signupEnabled) return "closed";
  const now = new Date();
  if (activity.signupDeadline && now > new Date(activity.signupDeadline)) return "closed";
  if (activity.end && now > new Date(activity.end)) return "closed";
  if (activity.maxAttendees !== null && activity.attendees.length >= activity.maxAttendees)
    return "closed";
  return "open";
}
