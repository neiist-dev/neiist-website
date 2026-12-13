import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { db_query } from "@/lib/db/connection";
import { mapDbGameScoreEntry, type DbGameScoreEntry, type GameScoreEntry } from "@/types/game";

export const getTopScores = async (limit = 5): Promise<GameScoreEntry[]> => {
  "use cache";
  cacheLife("minutes");
  cacheTag("game-leaderboard");

  const { rows } = await db_query<DbGameScoreEntry>(
    `SELECT name, best_score FROM neiist.get_game_leaderboard($1::INT)`,
    [limit]
  );

  return rows.map(mapDbGameScoreEntry);
};

export const getBestScore = async (istid: string): Promise<number> => {
  const {
    rows: [{ get_game_best_score: best }],
  } = await db_query<{ get_game_best_score: number }>(
    `SELECT neiist.get_game_best_score($1) AS get_game_best_score`,
    [istid]
  );
  return best;
};

export const submitScore = async (istid: string, score: number): Promise<number> => {
  const {
    rows: [{ submit_game_score: best }],
  } = await db_query<{ submit_game_score: number }>(
    `SELECT neiist.submit_game_score($1, $2::INT) AS submit_game_score`,
    [istid, score]
  );
  if (best === score) {
    revalidateTag("game-leaderboard", "max");
  }
  return best;
};
