import { afterEach, describe, expect, it, vi } from "vitest";
import type { Activity } from "@/types/events";
import {
  formatEventDateTime,
  getEventLastEditedIso,
  getUserCalendarEmails,
  getValidEventUrl,
  normalizeUserEmails,
  shouldIncludeCalendarEvent,
} from "@/utils/calendarUtils";

const activity = (overrides: Partial<Activity> = {}): Activity =>
  ({
    id: "evt-1",
    title: "Workshop de Git",
    description: "",
    start: new Date(2026, 2, 10, 9, 5),
    end: new Date(2026, 2, 10, 18, 30),
    allDay: false,
    location: ["Alameda"],
    type: "Workshop",
    teams: ["Dev-Team"],
    attendees: [],
    public: true,
    ...overrides,
  }) as Activity;

describe("formatEventDateTime", () => {
  it("formats dates as dd/mm/yyyy and times as HHhMM", () => {
    expect(formatEventDateTime(activity())).toEqual({
      startDate: "10/03/2026",
      endDate: "10/03/2026",
      startTime: "09h05",
      endTime: "18h30",
      isAllDay: false,
    });
  });

  it("flags all-day events", () => {
    expect(formatEventDateTime(activity({ allDay: true })).isAllDay).toBe(true);
  });

  it("returns TBD without dates", () => {
    expect(
      formatEventDateTime(activity({ start: undefined, end: undefined } as Partial<Activity>))
    ).toEqual({
      startDate: "TBD",
      endDate: "TBD",
      startTime: "TBD",
      endTime: "TBD",
      isAllDay: false,
    });
  });
});

describe("calendar emails", () => {
  it("includes the alternative email only once verified", () => {
    const user = {
      email: "ana@tecnico.pt",
      alternativeEmail: "ana@gmail.com",
      neiistEmail: "ana@neiist.pt",
    };
    expect(getUserCalendarEmails({ ...user, alternativeEmailVerified: true })).toEqual([
      "ana@tecnico.pt",
      "ana@gmail.com",
      "ana@neiist.pt",
    ]);
    expect(getUserCalendarEmails({ ...user, alternativeEmailVerified: false })).toEqual([
      "ana@tecnico.pt",
      "ana@neiist.pt",
    ]);
    expect(
      getUserCalendarEmails({ email: "  " } as Parameters<typeof getUserCalendarEmails>[0])
    ).toEqual([]);
  });

  it("normalises emails to a lowercase set", () => {
    expect(normalizeUserEmails([" Ana@Tecnico.PT ", null, "", "ana@tecnico.pt"])).toEqual(
      new Set(["ana@tecnico.pt"])
    );
  });
});

describe("shouldIncludeCalendarEvent", () => {
  const userEmails = new Set(["ana@tecnico.pt"]);

  it("shows public events to everyone", () => {
    expect(shouldIncludeCalendarEvent(activity())).toBe(true);
    expect(shouldIncludeCalendarEvent(activity(), userEmails)).toBe(true);
  });

  it("hides internal events from the public feed but not from members", () => {
    const internal = activity({ public: false });
    expect(shouldIncludeCalendarEvent(internal)).toBe(false);
    expect(shouldIncludeCalendarEvent(internal, userEmails)).toBe(true);
  });

  it("shows meetings only to their attendees", () => {
    const meeting = activity({ type: "Meeting", attendees: ["ANA@tecnico.pt "] });
    expect(shouldIncludeCalendarEvent(meeting, userEmails)).toBe(true);
    expect(shouldIncludeCalendarEvent(meeting, new Set(["rui@tecnico.pt"]))).toBe(false);
    expect(shouldIncludeCalendarEvent(meeting)).toBe(false);
  });

  it("skips events without a start", () => {
    expect(
      shouldIncludeCalendarEvent(activity({ start: undefined } as Partial<Activity>), userEmails)
    ).toBe(false);
  });

  it("filters a mixed list down to the public feed", () => {
    const events = [
      activity({ id: "public" }),
      activity({ id: "internal", public: false }),
      activity({ id: "meeting", type: "Meeting", attendees: ["ana@tecnico.pt"] }),
    ];
    expect(events.filter((e) => shouldIncludeCalendarEvent(e)).map((e) => e.id)).toEqual([
      "public",
    ]);
    expect(
      events.filter((e) => shouldIncludeCalendarEvent(e, userEmails)).map((e) => e.id)
    ).toEqual(["public", "internal", "meeting"]);
  });
});

describe("event links and timestamps", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("keeps only http urls", () => {
    expect(getValidEventUrl(activity({ url: "https://www.notion.so/x" }))).toBe(
      "https://www.notion.so/x"
    );
    expect(getValidEventUrl(activity({ url: "notion://x" }))).toBeUndefined();
    expect(getValidEventUrl(activity())).toBeUndefined();
  });

  it("uses the last edited time, or now", () => {
    expect(
      getEventLastEditedIso(activity({ lastEditedTime: new Date("2026-03-01T10:00:00Z") }))
    ).toBe("2026-03-01T10:00:00.000Z");

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-10T12:00:00Z"));
    expect(getEventLastEditedIso(activity())).toBe("2026-03-10T12:00:00.000Z");
  });
});
