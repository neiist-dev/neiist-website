"use server";

import { getAuthenticatedUser } from "@/lib/auth";
import { getBestScore, submitScore } from "@/lib/db/repositories/gameScore.repository";
import { getRedisClient } from "@/lib/redis/client";

const GAME_START_TTL_SECONDS = 3600;
const MAX_GAME_SCORE = 50_000;

function gameStartKey(istid: string): string {
  return `game:start:${istid}`;
}

export async function getBestScoreAction(): Promise<number | null> {
  const session = await getAuthenticatedUser();
  return session ? getBestScore(session.user.istid) : null;
}

export async function startGameAction(): Promise<void> {
  const session = await getAuthenticatedUser();
  if (!session) return;
  const redis = getRedisClient();
  await redis.set(
    gameStartKey(session.user.istid),
    String(Date.now()),
    "EX",
    GAME_START_TTL_SECONDS
  );
}

export async function submitScoreAction(score: number): Promise<number | null> {
  const session = await getAuthenticatedUser();
  if (!session) return null;

  const redis = getRedisClient();
  const key = gameStartKey(session.user.istid);
  const rawStart = await redis.getdel(key);

  const startTime = rawStart ? Number(rawStart) : NaN;
  if (!Number.isFinite(startTime) || startTime <= 0) return null;

  const elapsedSeconds = (Date.now() - startTime) / 1000;
  if (
    !Number.isInteger(score) ||
    score < 0 ||
    score > MAX_GAME_SCORE ||
    score > elapsedSeconds * 22 + 10
  ) {
    return null;
  }

  return submitScore(session.user.istid, score);
}
