import type { Member } from "@/types/adventOfCode";

// Row k (0-based, top to bottom) is day floor(k / 2) + 1, part k % 2 + 1.
// A row is lit when some member has finished at least that many parts of that day.
export function rowStates(members: readonly Pick<Member, "days">[], days: number): boolean[] {
  return Array.from({ length: days * 2 }, (_, k) => {
    const dayIndex = Math.floor(k / 2);
    const part = (k % 2) + 1;
    return members.some((member) => (member.days[dayIndex] ?? 0) >= part);
  });
}
