// Advent of Code event settings, shared by every AoC-related file.
// Only import this file from server code: it reads the AoC session cookie.
import type { DayProgress, Member } from "@/types/adventOfCode";

export const YEAR = 2026;
// TODO(confirm): 12 if the event ends on 12/12 like last year; change to 25 for the full month
export const DAYS = 12;

// TODO(confirm): repo URL and contact email. AoC asks automated clients to identify themselves.
const USER_AGENT = "github.com/neiist/neiist-website (neiist@tecnico.ulisboa.pt)";
const FETCH_TIMEOUT_MS = 10_000;

export type AocErrorKind = "config" | "network" | "http" | "parse";

export class AocError extends Error {
  readonly kind: AocErrorKind;

  constructor(kind: AocErrorKind, message: string) {
    super(message);
    this.name = "AocError";
    this.kind = kind;
  }
}

// Returns the raw JSON from AoC.
export async function fetchRawLeaderboard(): Promise<unknown> {
  const session = process.env.AOC_SESSION?.trim();
  const leaderboardId = process.env.AOC_LEADERBOARD_ID?.trim();

  if (!session) throw new AocError("config", "AOC_SESSION is not set");
  if (!leaderboardId || !/^\d+$/.test(leaderboardId)) {
    throw new AocError("config", "AOC_LEADERBOARD_ID is missing or is not a number");
  }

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
    const reason = error instanceof Error ? error.message : String(error);
    throw new AocError("network", `Could not reach adventofcode.com: ${reason}`);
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
