import { describe, expect, it } from "vitest";
import type { FenixRegistration } from "@/types/fenix";
import { extractCourses } from "@/utils/userUtils";
import { createMockFenixPerson } from "../../fixtures/fenix";

const LEIC = "Licenciatura em Engenharia Informática e de Computadores";

const registration = (
  name: NonNullable<FenixRegistration["degree"]>["name"],
  acronym: string | null = "LEIC-A"
): FenixRegistration => ({ degree: { name, acronym } });

describe("extractCourses", () => {
  it("uses the Portuguese degree name", () => {
    expect(
      extractCourses([registration({ "pt-PT": LEIC, "en-GB": "BSc Computer Science" })])
    ).toEqual([LEIC]);
  });

  it("falls back to the English name, then the acronym", () => {
    expect(extractCourses([registration({ "en-GB": "BSc Computer Science" })])).toEqual([
      "BSc Computer Science",
    ]);
    expect(extractCourses([registration({}, "LEIC-T")])).toEqual(["LEIC-T"]);
    expect(extractCourses([registration({ "pt-PT": "" }, "MEIC-A")])).toEqual(["MEIC-A"]);
    expect(extractCourses([registration(null, "MEIC-T")])).toEqual(["MEIC-T"]);
  });

  it("accepts a plain string name", () => {
    expect(extractCourses([registration(LEIC)])).toEqual([LEIC]);
  });

  it("trims names and skips registrations with nothing to show", () => {
    expect(
      extractCourses([
        registration({ "pt-PT": `  ${LEIC}  ` }),
        { degree: null },
        {},
        registration({}, null),
        registration({ "pt-PT": "   " }, null),
      ])
    ).toEqual([LEIC]);
  });

  it("keeps one entry per course name, in first-seen order", () => {
    expect(
      extractCourses([
        registration({ "pt-PT": LEIC }),
        registration({ "pt-PT": "Mestrado em Engenharia Informática" }),
        registration({ "pt-PT": LEIC }, "LEIC-T"),
        registration(` ${LEIC}`),
      ])
    ).toEqual([LEIC, "Mestrado em Engenharia Informática"]);
  });

  it("returns an empty array for no registrations", () => {
    expect(extractCourses([])).toEqual([]);
    expect(extractCourses(undefined)).toEqual([]);
    expect(extractCourses()).toEqual([]);
  });

  it("reads the registrations of a Fénix person response", () => {
    const person = createMockFenixPerson();
    expect(extractCourses(person.roles?.student?.registrations)).toHaveLength(
      person.roles!.student!.registrations!.length
    );
  });
});
