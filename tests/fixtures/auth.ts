import { signJWTWebCrypto } from "@/lib/security/jwt";
import type { UserRole } from "@/types/roles";
import { TEST_JWT_SECRET } from "../setup/testEnv";
import type { TestPersona } from "./testPersonas";

export function createSessionToken(persona: TestPersona, secret = TEST_JWT_SECRET): string {
  const { istid, name, email, role } = persona;
  return signJWTWebCrypto({ istid, name, email, roles: [role as UserRole] }, secret);
}
