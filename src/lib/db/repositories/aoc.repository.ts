import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { db_query } from "@/lib/db/connection";
import type { DayProgress, Member } from "@/types/adventOfCode";
import { DatabaseError } from "@/types/errors";

export const syncLeaderboardToDb = async (year: number, members: Member[]): Promise<void> => {
  if (members.length === 0) return;

  const entries = members.map((m) => ({
    id: m.id,
    name: m.name,
    score: m.score,
    stars: m.stars,
    days: m.days,
  }));

  await db_query(`SELECT neiist.sync_aoc_leaderboard($1::SMALLINT, $2::JSONB)`, [
    year,
    JSON.stringify(entries),
  ]);
};

export const getLeaderboardFromDb = async (year: number): Promise<Member[]> => {
  "use cache";
  cacheLife("minutes");
  cacheTag("aoc", `aoc-${year}`);

  const { rows } = await db_query<{
    aoc_id: number;
    aoc_name: string | null;
    local_score: number;
    stars: number;
    days: number[];
  }>(`SELECT * FROM neiist.get_aoc_leaderboard($1::SMALLINT)`, [year]);

  return rows.map((row) => ({
    id: row.aoc_id,
    name: row.aoc_name?.trim() || `anonymous #${row.aoc_id}`,
    score: Number(row.local_score),
    stars: Number(row.stars),
    days: (row.days ?? []).map((d) => (d === 2 ? 2 : d === 1 ? 1 : 0)) as DayProgress[],
  }));
};

export const getAvailableAocYears = async (): Promise<number[]> => {
  "use cache";
  cacheLife("minutes");
  cacheTag("aoc");

  const { rows } = await db_query<{ year: number }>(`SELECT year FROM neiist.get_aoc_years()`);
  return rows.map((row) => Number(row.year));
};

export const signUpAoc = async (
  userIstid: string,
  aocId: number,
  year: number,
  activityId: string
): Promise<{ ticket_code: string; qr_signature: string | null }> => {
  try {
    const { rows } = await db_query<{
      ticket_code: string;
      qr_signature: string | null;
    }>(`SELECT * FROM neiist.sign_up_aoc($1, $2::INTEGER, $3::SMALLINT, $4)`, [
      userIstid,
      aocId,
      year,
      activityId,
    ]);

    revalidateTag("aoc", "max");
    revalidateTag(`aoc-user-${userIstid}`, "max");
    revalidateTag("activities", "max");

    return rows[0];
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    const code = (err as { code?: string; status?: number })?.code;
    const status = (err as { status?: number })?.status;
    if (message.includes("AOC_USER_ALREADY_LINKED"))
      throw new DatabaseError("This account is already signed up for Advent of Code.", 409);

    if (message.includes("AOC_ACCOUNT_CONFLICT") || code === "23505" || status === 409)
      throw new DatabaseError("This Advent of Code ID is already linked to another account.", 409);

    throw err;
  }
};

export const getUserAocAccount = async (
  userIstid: string
): Promise<{ aocId: number; aocName: string | null } | null> => {
  "use cache";
  cacheTag("aoc", `aoc-user-${userIstid}`);

  const { rows } = await db_query<{ aoc_id: number; aoc_name: string | null }>(
    `SELECT * FROM neiist.get_user_aoc_account($1)`,
    [userIstid]
  );
  if (!rows[0]) return null;
  return {
    aocId: rows[0].aoc_id,
    aocName: rows[0].aoc_name,
  };
};

export interface SignedUpAocUser {
  aocId: number;
  aocName: string | null;
  userName: string;
}

export const getSignedUpAocUsers = async (year: number): Promise<SignedUpAocUser[]> => {
  "use cache";
  cacheLife("minutes");
  cacheTag("aoc", `aoc-${year}`, "activities");

  const { rows } = await db_query<{
    aoc_id: number;
    aoc_name: string | null;
    user_name: string;
  }>(`SELECT * FROM neiist.get_signed_up_aoc_users($1::SMALLINT)`, [year]);

  return rows.map((row) => ({
    aocId: row.aoc_id,
    aocName: row.aoc_name,
    userName: row.user_name,
  }));
};
