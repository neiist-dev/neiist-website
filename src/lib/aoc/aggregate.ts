import type { Member } from "@/types/adventOfCode";

// Row c (0-based, bottom to top; index 0 is day 1, part 1) is day floor(c / 2) + 1, part c % 2 + 1.
// A row is lit when some member has finished at least that many parts of that day.
export function rowStates(members: readonly Pick<Member, "days">[], days: number): boolean[] {
  return Array.from({ length: days * 2 }, (_, k) => {
    const dayIndex = Math.floor(k / 2);
    const part = (k % 2) + 1;
    return members.some((member) => (member.days[dayIndex] ?? 0) >= part);
  });
}
