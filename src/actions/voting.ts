"use server";

import { requireUser } from "@/lib/auth";
import { getUserVotes, submitVotes } from "@/lib/db/repositories/voting.repository";

export async function getUserVotesForSessionsAction(
  sessionIds: number[]
): Promise<Record<number, string[]>> {
  const { user } = await requireUser();
  const validIds = sessionIds.filter((id) => Number.isInteger(id) && id > 0);
  if (validIds.length === 0) return {};

  const entries = await Promise.all(
    validIds.map(async (id) => [id, await getUserVotes(id, user.istid)] as const)
  );
  return Object.fromEntries(entries);
}

export async function submitVotesAction(sessionId: number, nomineeIds: string[]): Promise<void> {
  const { user } = await requireUser();

  if (!sessionId || typeof sessionId !== "number") throw new Error("ID de sessão inválido");

  const validNomineeIds = nomineeIds
    .map(String)
    .map((s) => s.trim())
    .filter(Boolean);

  if (validNomineeIds.length === 0) throw new Error("Pelo menos uma opção deve ser selecionada.");

  await submitVotes(sessionId, user.istid, validNomineeIds);
}
