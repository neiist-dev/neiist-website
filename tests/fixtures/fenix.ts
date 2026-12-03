import type { FenixOAuthTokenResponse, FenixPersonResponse } from "@/types/fenix";
import { TEST_PERSONAS } from "./testPersonas";

export function createMockFenixPerson(
  overrides: Partial<FenixPersonResponse> = {}
): FenixPersonResponse {
  const { istid, name, email, courses } = TEST_PERSONAS.student;
  return {
    username: istid,
    name,
    displayName: name,
    email,
    institutionalEmail: email,
    phone: "912345678",
    roles: {
      student: {
        registrations: courses.map((course) => ({
          degree: { name: { "pt-PT": course }, acronym: "LEIC-T" },
        })),
      },
    },
    ...overrides,
  };
}

export function createMockFenixTokenResponse(
  overrides: Partial<FenixOAuthTokenResponse> = {}
): FenixOAuthTokenResponse {
  return {
    access_token: "test-fenix-access-token",
    refresh_token: "test-fenix-refresh-token",
    expires_in: 3600,
    ...overrides,
  };
}
