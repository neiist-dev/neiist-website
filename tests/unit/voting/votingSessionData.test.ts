// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createVotingSessionAction,
  deleteVotingSessionAction,
  finishVotingAction,
  startVotingAction,
  togglePublishResultsAction,
} from "@/actions/admin/voting";
import { requirePermission } from "@/lib/auth";
import {
  addVotingSession,
  deleteVotingSession,
  finishVoting,
  setSessionShowResults,
  startVoting,
} from "@/lib/db/repositories/voting.repository";
import { votingImages } from "@/lib/imageStorage";

vi.mock("@/lib/auth", () => ({ requirePermission: vi.fn() }));
vi.mock("@/lib/db/repositories/voting.repository", () => ({
  addVotingSession: vi.fn(),
  deleteVotingSession: vi.fn(),
  finishVoting: vi.fn(),
  setSessionShowResults: vi.fn(),
  startVoting: vi.fn(),
}));
vi.mock("@/lib/imageStorage", () => ({ votingImages: { save: vi.fn() } }));

const form = (fields: Record<string, string | File>) => {
  const fd = new FormData();
  for (const [key, value] of Object.entries(fields)) fd.set(key, value);
  return fd;
};

const image = (name: string) => new File(["fake image"], name, { type: "image/png" });

async function submit(fields: Record<string, string | File>) {
  const result = await createVotingSessionAction(form(fields));
  const saved = vi.mocked(addVotingSession).mock.calls[0]?.[0];
  return { result, saved };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(votingImages.save).mockImplementation(async (file) => {
    const id = `stored-${(file as File).name}`;
    return { id, url: `/api/voting/photo/${id}` };
  });
});

describe("createVotingSessionAction", () => {
  it("requires the voting:write permission", async () => {
    await submit({ type: "users", name: "Eleições", customUsers: "ist100001,ist100002" });

    expect(requirePermission).toHaveBeenCalledWith("voting:write");
  });

  it("does not save anything when the permission check fails", async () => {
    vi.mocked(requirePermission).mockRejectedValueOnce(new Error("NEXT_REDIRECT"));

    await expect(createVotingSessionAction(form({ type: "users" }))).rejects.toThrow(
      "NEXT_REDIRECT"
    );
    expect(addVotingSession).not.toHaveBeenCalled();
  });

  it("extracts the shared fields, trimmed", async () => {
    const { result, saved } = await submit({
      type: "users",
      name: "  Eleições NEIIST  ",
      description: "  Mandato 2025/2026 ",
      startAt: "2025-10-01T09:00",
      endAt: "2025-10-01T18:00",
      maxChoices: "3",
      customUsers: "ist100001,ist100002",
    });

    expect(result).toEqual({ ok: true });
    expect(saved).toEqual({
      name: "Eleições NEIIST",
      description: "Mandato 2025/2026",
      type: "users",
      maxChoices: 3,
      startAt: "2025-10-01T09:00",
      endAt: "2025-10-01T18:00",
      nomineeIds: ["ist100001", "ist100002"],
    });
  });

  it("leaves blank optional fields undefined and defaults to one choice", async () => {
    const { saved } = await submit({
      type: "users",
      name: "Eleições",
      description: "   ",
      startAt: "",
      customUsers: "ist100001",
    });

    expect(saved).toMatchObject({
      description: undefined,
      startAt: undefined,
      endAt: undefined,
      maxChoices: 1,
    });
  });

  describe("users sessions", () => {
    it("cleans up the nominee list", async () => {
      const { saved } = await submit({
        type: "users",
        name: "Eleições",
        customUsers: " ist100001 , ,ist100002,",
      });

      expect(saved?.nomineeIds).toEqual(["ist100001", "ist100002"]);
    });

    it("requires nominees", async () => {
      const { result } = await submit({ type: "users", name: "Eleições" });

      expect(result).toEqual({ ok: false, error: "customUsers is required" });
    });
  });

  describe("activity sessions", () => {
    it("extracts the activity and its nominees", async () => {
      const { saved } = await submit({
        type: "activity",
        name: "Melhor projeto",
        activityId: "act-42",
        activityNominees: "ist100003,ist100004",
      });

      expect(saved).toMatchObject({
        type: "activity",
        activityId: "act-42",
        nomineeIds: ["ist100003", "ist100004"],
      });
    });

    it("allows an activity without preselected nominees", async () => {
      const { saved } = await submit({
        type: "activity",
        name: "Melhor projeto",
        activityId: "act-42",
      });

      expect(saved?.nomineeIds).toEqual([]);
    });

    it("requires the activity", async () => {
      const { result } = await submit({ type: "activity", name: "Melhor projeto" });

      expect(result).toEqual({ ok: false, error: "activityId is required" });
    });
  });

  describe("custom sessions", () => {
    it("keeps named options, generates missing ids and stores uploaded images", async () => {
      const options = [
        { id: "pizza", name: " Pizza ", description: " Com ananás " },
        { name: "Sushi", photoPath: "existing-photo" },
        { name: "   " },
      ];
      const { saved } = await submit({
        type: "custom",
        name: "Jantar",
        customOptions: JSON.stringify(options),
        customImage_pizza: image("pizza.png"),
        customDescImage_pizza: image("pizza-menu.png"),
      });

      expect(saved?.customOptions).toEqual([
        {
          id: "pizza",
          name: "Pizza",
          description: "Com ananás",
          photoPath: "stored-pizza.png",
          descriptionPhotoPath: "stored-pizza-menu.png",
        },
        {
          id: expect.stringMatching(/^opt_2_[0-9a-f]{8}$/),
          name: "Sushi",
          description: undefined,
          photoPath: "existing-photo",
          descriptionPhotoPath: "existing-photo",
        },
      ]);
    });

    it("matches images by position for options without an id", async () => {
      const { saved } = await submit({
        type: "custom",
        name: "Jantar",
        customOptions: JSON.stringify([{ name: "Pizza" }, { name: "Sushi" }]),
        customImage_1: image("sushi.png"),
      });

      expect(saved?.customOptions?.map((o) => o.photoPath)).toEqual([
        undefined,
        "stored-sushi.png",
      ]);
    });

    it("ignores empty file inputs", async () => {
      const { saved } = await submit({
        type: "custom",
        name: "Jantar",
        customOptions: JSON.stringify([
          { id: "a", name: "A" },
          { id: "b", name: "B" },
        ]),
        customImage_a: new File([], "empty.png"),
      });

      expect(votingImages.save).not.toHaveBeenCalled();
      expect(saved?.customOptions?.[0]?.photoPath).toBeUndefined();
    });

    it("needs at least two named options", async () => {
      const { result } = await submit({
        type: "custom",
        name: "Jantar",
        customOptions: JSON.stringify([{ name: "Pizza" }, { name: "" }]),
      });

      expect(result).toEqual({
        ok: false,
        error: "Pelo menos duas opções devem ser configuradas.",
      });
    });

    it("rejects options that are not valid JSON", async () => {
      const { result } = await submit({ type: "custom", name: "Jantar", customOptions: "[{" });

      expect(result).toEqual({
        ok: false,
        error: "Erro ao processar as opções customizadas.",
      });
    });
  });

  it.each([
    [{ name: "Eleições" }, "type is required"],
    [{ type: "  ", name: "Eleições" }, "type is required"],
    [{ type: "ranked", name: "Eleições" }, "Unsupported voting type: ranked"],
    [{ type: "toString", name: "Eleições" }, "Unsupported voting type: toString"],
    [{ type: "users", customUsers: "ist100001" }, "name is required"],
    [{ type: "users", name: "Eleições", maxChoices: "two" }, "maxChoices must be a valid integer"],
    [
      { type: "users", name: "Eleições", maxChoices: "0" },
      "O número de escolhas por votante deve ser entre 1 e 5.",
    ],
    [
      { type: "users", name: "Eleições", maxChoices: "6" },
      "O número de escolhas por votante deve ser entre 1 e 5.",
    ],
  ])("rejects %j with %s", async (fields, error) => {
    const { result } = await submit(fields);

    expect(result).toEqual({ ok: false, error });
    expect(addVotingSession).not.toHaveBeenCalled();
  });

  it("reports a database failure without throwing", async () => {
    vi.mocked(addVotingSession).mockRejectedValueOnce(new Error("connection refused"));

    const { result } = await submit({ type: "users", name: "Eleições", customUsers: "ist100001" });

    expect(result).toEqual({ ok: false, error: "connection refused" });
  });
});

describe("session lifecycle actions", () => {
  it.each([
    ["start", startVotingAction, startVoting],
    ["finish", finishVotingAction, finishVoting],
    ["delete", deleteVotingSessionAction, deleteVotingSession],
  ] as const)("%s checks permission and passes the session id on", async (_, action, repo) => {
    await action(7);

    expect(requirePermission).toHaveBeenCalledWith("voting:write");
    expect(repo).toHaveBeenCalledWith(7);
  });

  it("publishes and hides results", async () => {
    await togglePublishResultsAction(7, true);
    await togglePublishResultsAction(7, false);

    expect(setSessionShowResults).toHaveBeenNthCalledWith(1, 7, true);
    expect(setSessionShowResults).toHaveBeenNthCalledWith(2, 7, false);
  });

  it.each([0, Number.NaN, "7" as unknown as number])("rejects session id %j", async (id) => {
    await expect(startVotingAction(id)).rejects.toThrow("ID de sessão inválido");
    await expect(finishVotingAction(id)).rejects.toThrow("ID de sessão inválido");
    expect(startVoting).not.toHaveBeenCalled();
    expect(finishVoting).not.toHaveBeenCalled();
  });

  it("does not change the session when the permission check fails", async () => {
    vi.mocked(requirePermission).mockRejectedValueOnce(new Error("NEXT_REDIRECT"));

    await expect(startVotingAction(7)).rejects.toThrow("NEXT_REDIRECT");
    expect(startVoting).not.toHaveBeenCalled();
  });
});
