import { getFirstAndLastName } from "@/utils/userUtils";

export interface DbGameScoreEntry {
  name: string;
  best_score: number;
}

export interface GameScoreEntry {
  readonly name: string;
  readonly score: number;
}

export function mapDbGameScoreEntry(raw: DbGameScoreEntry): GameScoreEntry {
  return {
    name: getFirstAndLastName(raw.name),
    score: Number(raw.best_score),
  };
}
