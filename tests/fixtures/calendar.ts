import { vi } from "vitest";
import type { NotionPageProperties, NotionPageResult } from "@/types/notion";

interface NotionPageOverrides extends Partial<Omit<NotionPageResult, "properties">> {
  properties?: Partial<NotionPageProperties>;
}

export function createMockNotionEventPage(overrides: NotionPageOverrides = {}): NotionPageResult {
  const { properties, ...page } = overrides;
  return {
    id: "test-notion-page-id",
    url: "https://www.notion.so/test-notion-page-id",
    last_edited_time: "2030-01-01T12:00:00.000Z",
    ...page,
    properties: {
      Name: { title: [{ plain_text: "Test Event" }] },
      Date: { date: { start: "2030-01-15T18:00:00.000Z", end: "2030-01-15T20:00:00.000Z" } },
      Location: { multi_select: [{ name: "Taguspark" }] },
      Type: { select: { name: "Workshop" } },
      Team: { multi_select: [{ name: "Dev-Team" }] },
      Attendees: { people: [] },
      Public: { checkbox: true },
      ...properties,
    } satisfies NotionPageProperties,
  };
}

export function createMockGoogleCalendarClient() {
  return {
    calendarList: { list: vi.fn(async () => ({ data: { items: [] as unknown[] } })) },
    calendars: { insert: vi.fn(async () => ({ data: { id: "test-calendar-id" } })) },
    acl: { insert: vi.fn(async () => ({ data: {} })) },
    events: {
      list: vi.fn(async () => ({ data: { items: [] as unknown[] } })),
      insert: vi.fn(async () => ({ data: { id: "test-google-event-id" } })),
      update: vi.fn(async () => ({ data: { id: "test-google-event-id" } })),
      delete: vi.fn(async () => ({ data: {} })),
    },
  };
}
