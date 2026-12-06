// @vitest-environment node
import crypto from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type JwtPayload, signJWTWebCrypto, verifyJWTWebCrypto } from "@/lib/security/jwt";
import { UserRole } from "@/types/roles";

const SECRET = "unit-test-secret";
const NOW = new Date("2026-03-10T12:00:00Z");
const NOW_S = NOW.getTime() / 1000;

const payload: JwtPayload = {
  istid: "ist1123456",
  roles: [UserRole._MEMBER],
  name: "Ana Silva",
  email: "ana@tecnico.pt",
};

const b64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");

/** Builds a correctly signed token from raw header and payload objects. */
const signRaw = (header: unknown, body: unknown, secret = SECRET) => {
  const data = `${b64(header)}.${b64(body)}`;
  return `${data}.${crypto.createHmac("sha256", secret).update(data).digest("base64url")}`;
};

const decodePart = (token: string, index: number) =>
  JSON.parse(Buffer.from(token.split(".")[index], "base64url").toString("utf8"));

describe("jwt", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  describe("signJWTWebCrypto", () => {
    it("creates a three-part base64url token", () => {
      const token = signJWTWebCrypto(payload, SECRET);

      expect(token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/);
      expect(decodePart(token, 0)).toEqual({ alg: "HS256", typ: "JWT" });
    });

    it("sets iat and a 24 hour exp by default", () => {
      const body = decodePart(signJWTWebCrypto(payload, SECRET), 1);
      expect(body).toEqual({ ...payload, iat: NOW_S, exp: NOW_S + 24 * 60 * 60 });
    });

    it("uses a custom lifetime and keeps an explicit iat and exp", () => {
      expect(decodePart(signJWTWebCrypto(payload, SECRET, 60), 1).exp).toBe(NOW_S + 60);
      expect(
        decodePart(signJWTWebCrypto({ ...payload, iat: 1, exp: NOW_S + 5 }, SECRET), 1)
      ).toMatchObject({ iat: 1, exp: NOW_S + 5 });
    });

    it("signs with JWT_SECRET by default", () => {
      vi.stubEnv("JWT_SECRET", "from-env");
      expect(verifyJWTWebCrypto(signJWTWebCrypto(payload), "from-env")).not.toBeNull();
    });

    it("refuses to sign without a secret", () => {
      expect(() => signJWTWebCrypto(payload, "")).toThrow("JWT_SECRET is required to sign JWT");
    });
  });

  describe("verifyJWTWebCrypto", () => {
    it("returns the payload for a token signed with the same secret", () => {
      expect(verifyJWTWebCrypto(signJWTWebCrypto(payload, SECRET), SECRET)).toEqual({
        ...payload,
        iat: NOW_S,
        exp: NOW_S + 24 * 60 * 60,
      });
    });

    it("rejects a token signed with another secret", () => {
      expect(verifyJWTWebCrypto(signJWTWebCrypto(payload, "other"), SECRET)).toBeNull();
    });

    it("rejects a tampered signature", () => {
      const [header, body, signature] = signJWTWebCrypto(payload, SECRET).split(".");
      const flipped = `${signature[0] === "A" ? "B" : "A"}${signature.slice(1)}`;

      expect(verifyJWTWebCrypto(`${header}.${body}.${flipped}`, SECRET)).toBeNull();
      expect(verifyJWTWebCrypto(`${header}.${body}.${signature.slice(0, -4)}`, SECRET)).toBeNull();
    });

    it("rejects a tampered payload", () => {
      const [header, , signature] = signJWTWebCrypto(payload, SECRET).split(".");
      const forged = b64({ ...payload, roles: [UserRole._ADMIN], exp: NOW_S + 60 });

      expect(verifyJWTWebCrypto(`${header}.${forged}.${signature}`, SECRET)).toBeNull();
    });

    it("rejects an expired token, including one expiring right now", () => {
      expect(
        verifyJWTWebCrypto(signJWTWebCrypto({ ...payload, exp: NOW_S - 1 }, SECRET), SECRET)
      ).toBeNull();
      expect(
        verifyJWTWebCrypto(signJWTWebCrypto({ ...payload, exp: NOW_S }, SECRET), SECRET)
      ).toBeNull();
    });

    it("rejects a token once its lifetime has passed", () => {
      const token = signJWTWebCrypto(payload, SECRET, 60);
      vi.advanceTimersByTime(59_000);
      expect(verifyJWTWebCrypto(token, SECRET)).not.toBeNull();
      vi.advanceTimersByTime(1_000);
      expect(verifyJWTWebCrypto(token, SECRET)).toBeNull();
    });

    it("rejects a token that is not valid yet", () => {
      const future = signJWTWebCrypto({ ...payload, nbf: NOW_S + 60 }, SECRET);
      const current = signJWTWebCrypto({ ...payload, nbf: NOW_S }, SECRET);

      expect(verifyJWTWebCrypto(future, SECRET)).toBeNull();
      expect(verifyJWTWebCrypto(current, SECRET)).not.toBeNull();
    });

    it.each([
      ["undefined", undefined],
      ["null", null],
      ["empty", ""],
      ["one part", "abc"],
      ["two parts", "abc.def"],
      ["four parts", "a.b.c.d"],
      ["an empty part", "a..c"],
      ["not base64 json", "a.b.c"],
      ["too long", `${"a".repeat(4097)}.b.c`],
    ])("rejects a token that is %s", (_, token) => {
      expect(verifyJWTWebCrypto(token, SECRET)).toBeNull();
    });

    it.each([
      ["empty", ""],
      ["undefined", undefined],
    ])("rejects every token when the secret is %s", (_, secret) => {
      vi.stubEnv("JWT_SECRET", "");
      expect(verifyJWTWebCrypto(signJWTWebCrypto(payload, SECRET), secret)).toBeNull();
    });

    it("rejects an algorithm other than HS256", () => {
      const body = { ...payload, exp: NOW_S + 60 };
      expect(verifyJWTWebCrypto(signRaw({ alg: "none", typ: "JWT" }, body), SECRET)).toBeNull();
      expect(verifyJWTWebCrypto(signRaw({ alg: "HS512", typ: "JWT" }, body), SECRET)).toBeNull();
      expect(
        verifyJWTWebCrypto(signRaw({ alg: "HS256", typ: "JWT" }, body), SECRET)
      ).not.toBeNull();
    });

    it.each([
      ["no exp", { istid: "ist1", roles: [] }],
      ["a string exp", { istid: "ist1", roles: [], exp: String(NOW_S + 60) }],
      ["no istid", { roles: [], exp: NOW_S + 60 }],
      ["roles that are not an array", { istid: "ist1", roles: "admin", exp: NOW_S + 60 }],
      ["a non-object payload", "ist1"],
    ])("rejects a signed payload with %s", (_, body) => {
      expect(verifyJWTWebCrypto(signRaw({ alg: "HS256", typ: "JWT" }, body), SECRET)).toBeNull();
    });
  });
});
