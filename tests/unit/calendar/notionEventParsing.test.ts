import { describe, expect, it, vi } from "vitest";
import { mapNotionResultToPage } from "@/types/notion";
import {
  buildICalDatesFromNotion,
  parseNotionDates,
  parseNotionPageToEvent,
} from "@/utils/eventsUtils";
import { createMockNotionEventPage } from "../../fixtures/calendar";

vi.mock("@notionhq/client", () => ({ Client: class {} }));
vi.mock("@/lib/db/repositories/event.repository", () => ({}));
vi.mock("@/lib/redis/queue", () => ({}));

type Overrides = Parameters<typeof createMockNotionEventPage>[0];
const parse = (overrides?: Overrides) =>
  parseNotionPageToEvent(mapNotionResultToPage(createMockNotionEventPage(overrides)));

describe("mapNotionResultToPage", () => {
  it("keeps the page fields", () => {
    const result = createMockNotionEventPage();
    expect(mapNotionResultToPage(result)).toEqual({
      id: "test-notion-page-id",
      url: "https://www.notion.so/test-notion-page-id",
      properties: result.properties,
      last_edited_time: "2030-01-01T12:00:00.000Z",
    });
  });
});

describe("parseNotionPageToEvent", () => {
  it("parses the fixture page", () => {
    expect(parse()).toEqual({
      id: "test-notion-page-id",
      title: "Test Event",
      date: "2030-01-15T18:00:00.000Z",
      end: "2030-01-15T20:00:00.000Z",
      url: "https://www.notion.so/test-notion-page-id",
      location: ["Taguspark"],
      type: "Workshop",
      teams: ["Dev-Team"],
      attendees: [],
      lastEditedTime: "2030-01-01T12:00:00.000Z",
      public: true,
    });
  });

  it("reads several teams, locations and attendee emails", () => {
    const event = parse({
      properties: {
        Team: { multi_select: [{ name: "Dev-Team" }, { name: "Divulgação" }] },
        Location: { multi_select: [{ name: "Alameda" }, { name: "Taguspark" }] },
        Type: { select: { name: "Palestra" } },
        Attendees: {
          people: [
            { person: { email: "ana@tecnico.pt" } },
            { name: "No email" },
            { person: { email: "rui@tecnico.pt" } },
          ],
        },
      },
    });

    expect(event).toMatchObject({
      teams: ["Dev-Team", "Divulgação"],
      location: ["Alameda", "Taguspark"],
      type: "Palestra",
      attendees: ["ana@tecnico.pt", "rui@tecnico.pt"],
    });
  });

  it("falls back from Team multi-select to Team select, then Teams", () => {
    expect(parse({ properties: { Team: { select: { name: "Contacto" } } } }).teams).toEqual([
      "Contacto",
    ]);
    expect(
      parse({
        properties: { Team: {}, Teams: { multi_select: [{ name: "Dev-Team" }] } },
      }).teams
    ).toEqual(["Dev-Team"]);
    expect(
      parse({ properties: { Team: {}, Teams: { select: { name: "Divulgação" } } } }).teams
    ).toEqual(["Divulgação"]);
    expect(parse({ properties: { Team: undefined } }).teams).toEqual([]);
  });

  it("reads the public flag from Public, then Público, and defaults to public", () => {
    expect(parse({ properties: { Public: { checkbox: false } } }).public).toBe(false);

    const ptPage = createMockNotionEventPage({ properties: { Public: undefined } });
    ptPage.properties["Público"] = { checkbox: false };
    expect(parseNotionPageToEvent(mapNotionResultToPage(ptPage)).public).toBe(false);

    expect(parse({ properties: { Public: undefined } }).public).toBe(true);
  });

  it("handles missing title, dates, type and locations", () => {
    const event = parse({
      properties: {
        Name: { title: [] },
        Date: { date: null },
        Type: { select: null },
        Location: undefined,
        Attendees: undefined,
      },
    });

    expect(event).toMatchObject({
      title: "Untitled Event",
      date: null,
      end: null,
      type: null,
      location: [],
      attendees: [],
    });
    expect(buildICalDatesFromNotion(event)).toBeNull();
  });
});

describe("parseNotionDates", () => {
  it("treats a date without time as an all-day event ending the next day", () => {
    expect(parseNotionDates("2026-03-10")).toEqual({
      start: new Date("2026-03-10T00:00:00Z"),
      end: new Date("2026-03-11T00:00:00Z"),
      allDay: true,
    });
    expect(parseNotionDates("2026-03-10", "2026-03-12")?.end).toEqual(
      new Date("2026-03-13T00:00:00Z")
    );
  });

  it("gives a timed event without an end one hour", () => {
    expect(parseNotionDates("2026-03-10T18:00:00Z")).toEqual({
      start: new Date("2026-03-10T18:00:00Z"),
      end: new Date("2026-03-10T19:00:00Z"),
      allDay: false,
    });
    expect(parseNotionDates("2026-03-10T18:00:00Z", "2026-03-10T21:00:00Z")?.end).toEqual(
      new Date("2026-03-10T21:00:00Z")
    );
  });

  it("returns null without a start", () => {
    expect(parseNotionDates(null)).toBeNull();
    expect(parseNotionDates(undefined, "2026-03-10")).toBeNull();
  });

  it("builds dates from a parsed event", () => {
    expect(buildICalDatesFromNotion(parse())).toEqual({
      start: new Date("2030-01-15T18:00:00.000Z"),
      end: new Date("2030-01-15T20:00:00.000Z"),
      allDay: false,
    });
  });
});
