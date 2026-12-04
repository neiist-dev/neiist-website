// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { generateEventIcs } from "@/lib/email";

vi.mock("@/lib/ticketPng", () => ({ generateTicketPNG: vi.fn() }));
vi.mock("@/lib/m365/graph", () => ({ getGraphClient: vi.fn(), isM365MailConfigured: vi.fn() }));

const lines = (ics: string) => ics.split("\r\n");
const field = (ics: string, name: string) =>
  lines(ics)
    .find((l) => l.startsWith(`${name}:`) || l.startsWith(`${name};`))
    ?.replace(/^[^:]+:/, "");

const event = {
  title: "Workshop de Git",
  start: new Date("2026-03-10T18:00:00Z"),
  end: new Date("2026-03-10T20:30:00Z"),
  url: "https://neiist.pt/activities?event=evt-1",
};

describe("generateEventIcs", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("wraps one event in a VCALENDAR with CRLF line endings", () => {
    const ics = generateEventIcs(event);

    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.trimEnd().endsWith("END:VCALENDAR")).toBe(true);
    expect(lines(ics)).toContain("VERSION:2.0");
    expect(lines(ics)).toContain("X-WR-CALNAME:NEIIST Eventos");
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
    expect(ics.match(/END:VEVENT/g)).toHaveLength(1);
    expect(field(ics, "UID")).toBeTruthy();
    expect(field(ics, "DTSTAMP")).toMatch(/^\d{8}T\d{6}Z$/);
  });

  it("writes start and end in UTC", () => {
    const ics = generateEventIcs(event);
    expect(field(ics, "DTSTART")).toBe("20260310T180000Z");
    expect(field(ics, "DTEND")).toBe("20260310T203000Z");
    expect(ics).not.toContain("TZID");
  });

  it("defaults to a two hour event and accepts ISO strings", () => {
    const ics = generateEventIcs({ ...event, start: "2026-03-10T18:00:00Z", end: null });
    expect(field(ics, "DTSTART")).toBe("20260310T180000Z");
    expect(field(ics, "DTEND")).toBe("20260310T200000Z");
  });

  it("escapes commas, semicolons and newlines", () => {
    const ics = generateEventIcs({
      ...event,
      title: "Git; branches, merges",
      description: "Linha 1\nLinha 2",
      location: ["Alameda", "Taguspark"],
    });

    expect(field(ics, "SUMMARY")).toBe(String.raw`Git\; branches\, merges`);
    expect(field(ics, "DESCRIPTION")).toBe(String.raw`Linha 1\nLinha 2`);
    expect(field(ics, "LOCATION")).toBe(String.raw`Alameda\, Taguspark`);
  });

  it("accepts a single location and omits a missing one", () => {
    expect(field(generateEventIcs({ ...event, location: "Taguspark" }), "LOCATION")).toBe(
      "Taguspark"
    );
    expect(field(generateEventIcs({ ...event, location: [] }), "LOCATION")).toBeUndefined();
    expect(field(generateEventIcs(event), "LOCATION")).toBeUndefined();
  });

  it("uses the event url, or the site url", () => {
    expect(field(generateEventIcs(event), "URL")).toBe(event.url);

    vi.stubEnv("NEXT_PUBLIC_BASE_URL", "https://neiist.pt");
    expect(field(generateEventIcs({ ...event, url: undefined }), "URL")).toBe("https://neiist.pt");
  });
});
