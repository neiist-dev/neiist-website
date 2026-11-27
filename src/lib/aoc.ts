// Advent of Code event settings, shared by every AoC-related file.
// Only import this file from server code: it reads the AoC session cookie.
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

// Returns the raw JSON from AoC. Its shape is validated in the parsing step.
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
