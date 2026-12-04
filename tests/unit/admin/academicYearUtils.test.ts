import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getAcademicYearForDate,
  getCurrentAcademicYear,
  isCurrentAcademicYear,
  isMembershipInAcademicYear,
  parseAcademicYearRange,
} from "@/utils/academicYearUtils";

describe("parseAcademicYearRange", () => {
  it("spans September 1st to July 31st in UTC", () => {
    expect(parseAcademicYearRange("2024/2025")).toEqual({
      start: new Date("2024-09-01T00:00:00.000Z"),
      end: new Date("2025-07-31T23:59:59.999Z"),
    });
  });

  it.each([
    ["1999/2000", "1999-09-01T00:00:00.000Z", "2000-07-31T23:59:59.999Z"],
    ["2099/2100", "2099-09-01T00:00:00.000Z", "2100-07-31T23:59:59.999Z"],
  ])("parses %s across the century boundary", (academicYear, start, end) => {
    const range = parseAcademicYearRange(academicYear);

    expect(range.start.toISOString()).toBe(start);
    expect(range.end.toISOString()).toBe(end);
  });
});

describe("getAcademicYearForDate", () => {
  it.each([
    ["the first of September", new Date(2024, 8, 1), "2024/2025"],
    ["mid September", new Date(2024, 8, 15), "2024/2025"],
    ["New Year's Eve", new Date(2024, 11, 31), "2024/2025"],
    ["January", new Date(2025, 0, 10), "2024/2025"],
    ["July", new Date(2025, 6, 31), "2024/2025"],
    ["mid August", new Date(2025, 7, 15), "2024/2025"],
    ["the last day of August", new Date(2025, 7, 31), "2024/2025"],
  ])("places %s in the right year", (_, date, academicYear) => {
    expect(getAcademicYearForDate(date)).toBe(academicYear);
  });

  it("starts the next year on September 1st", () => {
    expect(getAcademicYearForDate(new Date(2025, 7, 31, 23, 59))).toBe("2024/2025");
    expect(getAcademicYearForDate(new Date(2025, 8, 1, 0, 0))).toBe("2025/2026");
  });
});

describe("getCurrentAcademicYear", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("uses today's date", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 4));

    expect(getCurrentAcademicYear()).toBe("2026/2027");
  });
});

describe("isMembershipInAcademicYear", () => {
  const YEAR = "2024/2025";

  it("includes a mandate inside the year", () => {
    expect(isMembershipInAcademicYear("2024-10-01", "2025-06-30", YEAR)).toBe(true);
  });

  it("includes an open-ended mandate that started earlier", () => {
    expect(isMembershipInAcademicYear("2023-10-01", null, YEAR)).toBe(true);
    expect(isMembershipInAcademicYear("2023-10-01", undefined, YEAR)).toBe(true);
  });

  it("includes mandates that only partly overlap", () => {
    expect(isMembershipInAcademicYear("2023-09-01", "2024-12-31", YEAR)).toBe(true);
    expect(isMembershipInAcademicYear("2025-03-01", "2025-12-31", YEAR)).toBe(true);
  });

  it("excludes a mandate that ended before the year", () => {
    expect(isMembershipInAcademicYear("2022-09-01", "2023-08-31", YEAR)).toBe(false);
  });

  it("excludes a mandate that starts after the year", () => {
    expect(isMembershipInAcademicYear("2025-09-01", null, YEAR)).toBe(false);
    expect(isMembershipInAcademicYear("2025-08-15", null, YEAR)).toBe(false);
  });

  it("leaves a mandate ending on the handover date in the outgoing year", () => {
    expect(isMembershipInAcademicYear("2023-09-01", "2024-08-31", YEAR)).toBe(false);
    expect(isMembershipInAcademicYear("2023-09-01", "2024-09-01", YEAR)).toBe(false);
    expect(isMembershipInAcademicYear("2023-09-01", "2024-09-01", "2023/2024")).toBe(true);
  });

  it("accepts Date objects", () => {
    expect(isMembershipInAcademicYear(new Date("2024-10-01"), new Date("2025-06-30"), YEAR)).toBe(
      true
    );
  });
});

describe("isCurrentAcademicYear", () => {
  const now = new Date(2025, 2, 15);

  it("includes dates since the last September 1st", () => {
    expect(isCurrentAcademicYear(new Date(2024, 8, 1), now)).toBe(true);
    expect(isCurrentAcademicYear(new Date(2025, 2, 1), now)).toBe(true);
  });

  it("excludes dates before the last September 1st", () => {
    expect(isCurrentAcademicYear(new Date(2024, 7, 31), now)).toBe(false);
  });

  it("rolls over on September 1st", () => {
    const september = new Date(2025, 8, 1);

    expect(isCurrentAcademicYear(new Date(2025, 2, 1), september)).toBe(false);
    expect(isCurrentAcademicYear(new Date(2025, 8, 1), september)).toBe(true);
  });

  it("rejects invalid dates", () => {
    expect(isCurrentAcademicYear("not a date", now)).toBe(false);
  });
});
