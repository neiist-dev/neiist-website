import { describe, expect, it } from "vitest";
import {
  type DbVotingSession,
  formatVotingDateRange,
  isUserVotingType,
  mapCustomOptionToDb,
  mapDbSessionResult,
  mapDbVotingNominee,
  mapDbVotingSession,
} from "@/types/voting";

const dbSession = (overrides: Partial<DbVotingSession> = {}): DbVotingSession => ({
  id: 7,
  name: "Eleições NEIIST",
  description: "Mandato 2025/2026",
  type: "users",
  activity_id: null,
  status: "voting",
  start_at: "2025-10-01T09:00:00.000Z",
  end_at: "2025-10-01T18:00:00.000Z",
  total_votes: "42",
  created_at: "2025-09-20T10:00:00.000Z",
  updated_at: "2025-10-01T09:00:00.000Z",
  show_results: true,
  max_choices: 3,
  ...overrides,
});

describe("mapDbVotingSession", () => {
  it("maps a full row, parsing dates and counts", () => {
    expect(mapDbVotingSession(dbSession({ activity_id: "act-42" }))).toEqual({
      id: 7,
      name: "Eleições NEIIST",
      description: "Mandato 2025/2026",
      type: "users",
      activityId: "act-42",
      status: "voting",
      startAt: new Date("2025-10-01T09:00:00.000Z"),
      endAt: new Date("2025-10-01T18:00:00.000Z"),
      totalVotes: 42,
      createdAt: new Date("2025-09-20T10:00:00.000Z"),
      updatedAt: new Date("2025-10-01T09:00:00.000Z"),
      showResults: true,
      maxChoices: 3,
    });
  });

  it("turns nulls into undefined and fills defaults", () => {
    const session = mapDbVotingSession(
      dbSession({
        description: null,
        start_at: null,
        end_at: null,
        total_votes: 0,
        show_results: undefined,
        max_choices: undefined,
      })
    );

    expect(session).toMatchObject({
      description: undefined,
      activityId: undefined,
      startAt: undefined,
      endAt: undefined,
      totalVotes: 0,
      showResults: false,
      maxChoices: 1,
    });
  });

  it("parses a numeric max_choices that arrives as a string", () => {
    const row = dbSession({ max_choices: "5" as unknown as number });

    expect(mapDbVotingSession(row).maxChoices).toBe(5);
  });
});

describe("mapDbSessionResult", () => {
  it("parses the vote count and keeps the photo path", () => {
    expect(
      mapDbSessionResult({
        nominee_id: "ist100001",
        nominee_name: "Test Admin",
        nominee_photo_path: "ist100001",
        vote_count: "12",
        description: null,
      })
    ).toEqual({
      nomineeId: "ist100001",
      nomineeName: "Test Admin",
      nomineePhotoPath: "ist100001",
      voteCount: 12,
      description: null,
    });
  });

  it("accepts a vote count that is already a number", () => {
    const result = mapDbSessionResult({
      nominee_id: "opt_1",
      nominee_name: "Pizza",
      nominee_photo_path: null,
      vote_count: 0,
      description: "Com ananás",
    });

    expect(result).toMatchObject({ voteCount: 0, nomineePhotoPath: null });
  });
});

describe("mapDbVotingNominee", () => {
  it("maps id, name and photos", () => {
    expect(
      mapDbVotingNominee({
        id: "opt_1",
        name: "Pizza",
        photo_path: "pizza",
        description_photo_path: "pizza-menu",
        description: "Com ananás",
      })
    ).toEqual({
      id: "opt_1",
      name: "Pizza",
      photoPath: "pizza",
      descriptionPhotoPath: "pizza-menu",
      description: "Com ananás",
    });
  });

  it("falls back to the main photo for the description photo", () => {
    const nominee = mapDbVotingNominee({
      id: "ist100001",
      name: "Test Admin",
      photo_path: "ist100001",
      description: null,
    });

    expect(nominee.descriptionPhotoPath).toBe("ist100001");
  });

  it("has no photos when the row has none", () => {
    const nominee = mapDbVotingNominee({
      id: "ist100001",
      name: "Test Admin",
      photo_path: null,
      description_photo_path: null,
      description: null,
    });

    expect(nominee).toMatchObject({ photoPath: null, descriptionPhotoPath: null });
  });
});

describe("mapCustomOptionToDb", () => {
  it("maps an option to a row", () => {
    expect(
      mapCustomOptionToDb({
        id: "opt_1",
        name: "Pizza",
        description: "Com ananás",
        photoPath: "pizza",
        descriptionPhotoPath: "pizza-menu",
      })
    ).toEqual({
      id: "opt_1",
      name: "Pizza",
      photo_path: "pizza",
      description_photo_path: "pizza-menu",
      description: "Com ananás",
    });
  });

  it("fills blanks and reuses the main photo", () => {
    expect(mapCustomOptionToDb({ name: "Sushi", photoPath: "sushi" })).toEqual({
      id: "",
      name: "Sushi",
      photo_path: "sushi",
      description_photo_path: "sushi",
      description: null,
    });
  });
});

describe("isUserVotingType", () => {
  it.each([
    ["users", true],
    ["activity", true],
    ["custom", false],
    [null, false],
    [undefined, false],
  ])("treats %s as a user vote: %s", (type, expected) => {
    expect(isUserVotingType(type)).toBe(expected);
  });
});

describe("formatVotingDateRange", () => {
  const start = new Date(2025, 9, 1, 12);
  const end = new Date(2025, 9, 3, 12);

  it("formats both ends day first in either locale", () => {
    expect(formatVotingDateRange(start, end)).toBe("01/10/2025 → 03/10/2025");
    expect(formatVotingDateRange(start, end, "en")).toBe("01/10/2025 → 03/10/2025");
  });

  it("marks a missing end", () => {
    expect(formatVotingDateRange(start, null)).toBe("01/10/2025 → ...");
    expect(formatVotingDateRange(null, end)).toBe("... → 03/10/2025");
  });

  it("shows a dash without dates", () => {
    expect(formatVotingDateRange(null, undefined)).toBe("—");
  });
});
