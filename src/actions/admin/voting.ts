"use server";

import crypto from "crypto";
import {
  addVotingSession,
  deleteVotingSession,
  finishVoting,
  getSessionNominees,
  getVotingSessionById,
  startVoting,
  setSessionShowResults,
} from "@/lib/db/repositories/voting.repository";
import { scheduleDelayedJob } from "@/lib/redis/queue";
import {
  type CustomOptionInput,
  type VotingSession,
  type VotingType,
  VOTING_TYPES,
} from "@/types/voting";
import { requirePermission } from "@/lib/auth";
import { votingImages } from "@/lib/imageStorage";

function requireString(value: FormDataEntryValue | null, field: string): string {
  if (typeof value !== "string" || value.trim() === "") throw new Error(`${field} is required`);
  return value.trim();
}

function requireInt(value: FormDataEntryValue | null, field: string): number {
  if (typeof value !== "string" || value.trim() === "") throw new Error(`${field} is required`);
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) throw new Error(`${field} must be a valid integer`);
  return parsed;
}

function optionalString(value: FormDataEntryValue | null): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function parseNomineeIds(raw: string | undefined): string[] {
  if (!raw) return [];
  return Array.from(
    new Set(
      raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );
}

type RawOption = {
  id?: string;
  name: string;
  description?: string;
  photoPath?: string;
  descriptionPhotoPath?: string;
};

type Extractor = (
  _fd: FormData,
  _savedPaths: string[]
) => Partial<VotingSession> | Promise<Partial<VotingSession>>;

async function savePhoto(file: File): Promise<string> {
  const saved = await votingImages.save(file);
  return saved.url;
}

function parseOptions(raw: string): RawOption[] {
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new Error("Erro ao processar as opções customizadas.", { cause: err });
  }
}

async function extractCustomOptions(
  fd: FormData,
  savedPaths: string[]
): Promise<CustomOptionInput[]> {
  const valid = parseOptions(requireString(fd.get("customOptions"), "customOptions"))
    .map((opt, i) => ({ opt, i, name: (opt.name || "").trim() }))
    .filter(({ name }) => name);

  if (valid.length < 2) throw new Error("Pelo menos duas opções devem ser configuradas.");

  return Promise.all(
    valid.map(async ({ opt, i, name }) => {
      const id = opt.id || `opt_${i + 1}_${crypto.randomUUID().slice(0, 8)}`;
      const file = fd.get(`customImage_${id}`) ?? fd.get(`customImage_${i}`);
      const descFile = fd.get(`customDescImage_${id}`) ?? fd.get(`customDescImage_${i}`);

      let photoPath = opt.photoPath?.trim() || undefined;
      if (file instanceof File && file.size > 0) {
        photoPath = await savePhoto(file);
        savedPaths.push(photoPath);
      }

      let descriptionPhotoPath = opt.descriptionPhotoPath?.trim() || undefined;
      if (descFile instanceof File && descFile.size > 0) {
        descriptionPhotoPath = await savePhoto(descFile);
        savedPaths.push(descriptionPhotoPath);
      }

      return {
        id,
        name,
        description: opt.description?.trim() || undefined,
        photoPath,
        descriptionPhotoPath,
      };
    })
  );
}

const extractors: Record<VotingType, Extractor> = {
  [VOTING_TYPES.ACTIVITY]: (fd) => {
    const nomineeIds = parseNomineeIds(optionalString(fd.get("activityNominees")));
    if (nomineeIds.length === 0)
      throw new Error("Pelo menos um candidato deve ser selecionado para a atividade.");

    return {
      activityId: requireString(fd.get("activityId"), "activityId"),
      nomineeIds,
    };
  },
  [VOTING_TYPES.USERS]: (fd) => {
    const nomineeIds = parseNomineeIds(requireString(fd.get("customUsers"), "customUsers"));
    if (nomineeIds.length === 0) throw new Error("Pelo menos um candidato deve ser selecionado.");

    return { nomineeIds };
  },
  [VOTING_TYPES.CUSTOM]: async (fd, savedPaths) => ({
    customOptions: await extractCustomOptions(fd, savedPaths),
  }),
};

async function extractVotingSessionData(
  fd: FormData,
  savedPaths: string[]
): Promise<Partial<VotingSession>> {
  const type = requireString(fd.get("type"), "type");
  if (!Object.hasOwn(extractors, type)) throw new Error(`Unsupported voting type: ${type}`);

  const maxChoicesRaw = fd.get("maxChoices");
  const maxChoices = maxChoicesRaw ? requireInt(maxChoicesRaw, "maxChoices") : 1;
  if (maxChoices < 1 || maxChoices > 5)
    throw new Error("O número de escolhas por votante deve ser entre 1 e 5.");

  const startAt = optionalString(fd.get("startAt"));
  const endAt = optionalString(fd.get("endAt"));
  if (startAt && endAt && new Date(endAt) <= new Date(startAt))
    throw new Error("A data de fim deve ser posterior à data de início.");

  const extra = await extractors[type as VotingType](fd, savedPaths);

  return {
    name: requireString(fd.get("name"), "name"),
    description: optionalString(fd.get("description")),
    type: type as VotingType,
    maxChoices,
    startAt,
    endAt,
    ...extra,
  };
}

async function scheduleSessionBoundaries(session: VotingSession | null): Promise<void> {
  if (!session) return;
  const now = Date.now();
  const startMs = session.startAt ? new Date(session.startAt).getTime() : NaN;
  const endMs = session.endAt ? new Date(session.endAt).getTime() : NaN;

  if (session.status === "idle" && Number.isFinite(startMs) && startMs > now)
    await scheduleDelayedJob(
      { type: "voting_boundary", session_id: session.id, boundary: "start" },
      startMs
    );

  if (Number.isFinite(endMs) && endMs > now)
    await scheduleDelayedJob(
      { type: "voting_boundary", session_id: session.id, boundary: "end" },
      endMs
    );
}

export async function createVotingSessionAction(
  formData: FormData
): Promise<{ ok: true } | { ok: false; error: string }> {
  await requirePermission("voting:write");

  const savedPaths: string[] = [];
  try {
    const sessionData = await extractVotingSessionData(formData, savedPaths);
    const created = await addVotingSession(sessionData);
    await scheduleSessionBoundaries(created);

    return { ok: true };
  } catch (err) {
    await Promise.all(savedPaths.map((p) => votingImages.remove(p).catch(() => {})));
    console.error("Failed to create voting session:", err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Erro ao criar sessão de votação",
    };
  }
}

function requireSessionId(id: number): number {
  if (!id || typeof id !== "number") throw new Error("ID de sessão inválido");
  return id;
}

export async function deleteVotingSessionAction(sessionId: number): Promise<void> {
  await requirePermission("voting:write");
  const validId = requireSessionId(sessionId);
  const nominees = await getSessionNominees(validId).catch(() => []);
  await deleteVotingSession(validId);

  const photoPaths = new Set<string>();
  for (const n of nominees) {
    if (n.photoPath) photoPaths.add(n.photoPath);
    if (n.descriptionPhotoPath) photoPaths.add(n.descriptionPhotoPath);
  }
  await Promise.all(Array.from(photoPaths).map((p) => votingImages.remove(p).catch(() => {})));
}

export async function startVotingAction(sessionId: number): Promise<void> {
  await requirePermission("voting:write");
  const validId = requireSessionId(sessionId);
  await startVoting(validId);
  await scheduleSessionBoundaries(await getVotingSessionById(validId));
}

export async function finishVotingAction(sessionId: number): Promise<void> {
  await requirePermission("voting:write");
  await finishVoting(requireSessionId(sessionId));
}

export async function togglePublishResultsAction(
  sessionId: number,
  showResults: boolean
): Promise<void> {
  await requirePermission("voting:write");
  await setSessionShowResults(requireSessionId(sessionId), showResults);
}
