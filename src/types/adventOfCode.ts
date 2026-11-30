// Number of completed parts (0, 1 or 2) for one day
export type DayProgress = 0 | 1 | 2;

export interface Member {
  id: number;
  name: string; // "anonymous #<id>" when the member has no name set on AoC
  score: number;
  stars: number;
  days: DayProgress[]; // length = numDays from AoC response; index 0 is day 1
}

export interface LeaderboardData {
  year: number;
  numDays: number;
  members: Member[];
}
