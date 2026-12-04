import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createActivitiesEvent,
  deleteActivitiesEventNoCache,
  getActivitiesEventsNoCache,
  updateActivitiesEvent,
} from "@/lib/db/repositories/event.repository";
import { cancelEventReminder, scheduleEventReminder } from "@/lib/redis/queue";
import type { Activity } from "@/types/events";
import type { NotionEvent } from "@/types/notion";
import { syncNotionEventsToDb } from "@/utils/eventsUtils";

vi.mock("@notionhq/client", () => ({ Client: class {} }));
vi.mock("@/lib/db/repositories/event.repository", () => ({
  createActivitiesEvent: vi.fn(),
  updateActivitiesEvent: vi.fn(),
  deleteActivitiesEventNoCache: vi.fn(),
  getActivitiesEventsNoCache: vi.fn(),
}));
vi.mock("@/lib/redis/queue", () => ({
  scheduleEventReminder: vi.fn(),
  cancelEventReminder: vi.fn(),
}));

const EDITED = "2026-03-01T10:00:00.000Z";

const notionEvent = (id: string, overrides: Partial<NotionEvent> = {}): NotionEvent => ({
  id,
  title: `Evento ${id}`,
  date: "2026-03-10T18:00:00.000Z",
  end: "2026-03-10T20:00:00.000Z",
  url: `https://www.notion.so/${id}`,
  location: ["Alameda"],
  type: "Workshop",
  teams: ["Dev-Team"],
  attendees: [],
  lastEditedTime: EDITED,
  public: true,
  ...overrides,
});

const dbEvent = (id: string, lastEditedTime?: string, sourceType = "notion") =>
  ({
    id,
    lastEditedTime: lastEditedTime ? new Date(lastEditedTime) : undefined,
    sourceType,
  }) as Activity;

describe("syncNotionEventsToDb", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates, updates, deletes and skips events by last edited time", async () => {
    vi.mocked(getActivitiesEventsNoCache).mockResolvedValue([
      dbEvent("A", "2026-02-01T10:00:00.000Z"),
      dbEvent("B", EDITED),
      dbEvent("C", EDITED),
      dbEvent("W", EDITED, "website"),
    ]);

    const result = await syncNotionEventsToDb([
      notionEvent("A"),
      notionEvent("B"),
      notionEvent("N", { public: false, type: null }),
      notionEvent("X", { date: null }),
    ]);

    expect(result).toEqual({ created: 1, updated: 1, deleted: 1, unchanged: 1 });
    expect(getActivitiesEventsNoCache).toHaveBeenCalledWith(false);

    expect(createActivitiesEvent).toHaveBeenCalledOnce();
    expect(createActivitiesEvent).toHaveBeenCalledWith({
      id: "N",
      title: "Evento N",
      description: "",
      url: "https://www.notion.so/N",
      location: ["Alameda"],
      type: "",
      teams: ["Dev-Team"],
      attendees: [],
      start: new Date("2026-03-10T18:00:00.000Z"),
      end: new Date("2026-03-10T20:00:00.000Z"),
      allDay: false,
      lastEditedTime: new Date(EDITED),
      public: false,
    });
    expect(updateActivitiesEvent).toHaveBeenCalledOnce();
    expect(updateActivitiesEvent).toHaveBeenCalledWith(expect.objectContaining({ id: "A" }));

    expect(vi.mocked(scheduleEventReminder).mock.calls.map(([e]) => e.id)).toEqual(["A", "N"]);
    expect(scheduleEventReminder).toHaveBeenCalledWith({
      id: "N",
      start: { dateTime: "2026-03-10T18:00:00.000Z" },
    });

    expect(deleteActivitiesEventNoCache).toHaveBeenCalledOnce();
    expect(deleteActivitiesEventNoCache).toHaveBeenCalledWith("C");
    expect(cancelEventReminder).toHaveBeenCalledOnce();
    expect(cancelEventReminder).toHaveBeenCalledWith("C");
  });

  it("updates an event that has no last edited time in the db", async () => {
    vi.mocked(getActivitiesEventsNoCache).mockResolvedValue([dbEvent("A")]);

    await expect(syncNotionEventsToDb([notionEvent("A")])).resolves.toEqual({
      created: 0,
      updated: 1,
      deleted: 0,
      unchanged: 0,
    });
  });

  it("never deletes events created on the website", async () => {
    vi.mocked(getActivitiesEventsNoCache).mockResolvedValue([dbEvent("W", EDITED, "website")]);

    await expect(syncNotionEventsToDb([])).resolves.toEqual({
      created: 0,
      updated: 0,
      deleted: 0,
      unchanged: 0,
    });
    expect(deleteActivitiesEventNoCache).not.toHaveBeenCalled();
  });
});
