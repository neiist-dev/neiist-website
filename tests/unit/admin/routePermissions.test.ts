// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "@/proxy";
import type { Permission } from "@/types/permissions";
import {
  checkRoles,
  mapAccessLabelToUserRole,
  mapRoleToUserRole,
  ROLE_HIERARCHY,
  UserRole,
} from "@/types/roles";
import type { User } from "@/types/user";
import {
  deriveAccessLabel,
  getDevOverridePermissions,
  hasPermission,
  ROLE_PRESETS,
} from "@/lib/security/permissions";
import { createSessionToken } from "../../fixtures/auth";
import { TEST_PERSONAS } from "../../fixtures/testPersonas";

const BASE_URL = "http://localhost:3000";

const visit = (path: string, headers: Record<string, string> = {}) =>
  proxy(new NextRequest(`${BASE_URL}${path}`, { headers }));

const asStudent = { cookie: `session=${createSessionToken(TEST_PERSONAS.student)}` };

const loginRedirectFor = (returnUrl: string) =>
  `${BASE_URL}/api/auth/login?returnUrl=${encodeURIComponent(returnUrl)}`;

describe("proxy login gate", () => {
  it.each([
    "/pt/profile",
    "/pt/my-orders",
    "/pt/my-tickets",
    "/pt/shop/checkout",
    "/pt/shop/pos",
    "/pt/shop/manage",
    "/pt/voting",
    "/pt/orders",
    "/pt/management",
    "/pt/activities/manage",
    "/pt/dinner",
    "/en/management",
  ])("sends anonymous visitors on %s to login", async (path) => {
    const response = await visit(path);

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(loginRedirectFor(path));
  });

  it("guards nested pages and keeps the query string", async () => {
    const response = await visit("/pt/orders/archive?year=2024");

    expect(response.headers.get("location")).toBe(loginRedirectFor("/pt/orders/archive?year=2024"));
  });

  it("adds the locale to the return URL when the path has none", async () => {
    const response = await visit("/management");

    expect(response.headers.get("location")).toBe(loginRedirectFor("/pt/management"));
  });

  it("answers prefetches with no content instead of a redirect", async () => {
    const response = await visit("/pt/management", { "next-router-prefetch": "1" });

    expect(response.status).toBe(204);
  });

  it.each(["/pt", "/pt/about-us", "/pt/shop", "/pt/shop/some-product", "/pt/activities"])(
    "lets anonymous visitors through to %s",
    async (path) => {
      const response = await visit(path);

      expect(response.headers.get("x-middleware-next")).toBe("1");
      expect(response.headers.get("location")).toBeNull();
    }
  );

  it("does not treat a route sharing a prefix as protected", async () => {
    const response = await visit("/pt/profiles");

    expect(response.headers.get("location")).toBeNull();
  });

  it.each(["/pt/profile", "/pt/voting", "/pt/management", "/pt/orders"])(
    "lets any signed-in user through to %s, leaving roles to the page",
    async (path) => {
      const response = await visit(path, asStudent);

      expect(response.headers.get("x-middleware-next")).toBe("1");
    }
  );

  it("treats a session signed with another secret as anonymous", async () => {
    const forged = createSessionToken(TEST_PERSONAS.admin, "not-the-real-secret");
    const response = await visit("/pt/management", { cookie: `session=${forged}` });

    expect(response.headers.get("location")).toBe(loginRedirectFor("/pt/management"));
  });
});

describe("roles", () => {
  it("ranks admin above coordinator above member above guest", () => {
    expect(ROLE_HIERARCHY[UserRole._ADMIN]).toBeGreaterThan(ROLE_HIERARCHY[UserRole._COORDINATOR]);
    expect(ROLE_HIERARCHY[UserRole._COORDINATOR]).toBeGreaterThan(ROLE_HIERARCHY[UserRole._MEMBER]);
    expect(ROLE_HIERARCHY[UserRole._MEMBER]).toBeGreaterThan(ROLE_HIERARCHY[UserRole._GUEST]);
  });

  it.each([
    ["admin", false, UserRole._ADMIN],
    ["coordinator", false, UserRole._COORDINATOR],
    [null, true, UserRole._MEMBER],
    [undefined, true, UserRole._MEMBER],
    [null, false, UserRole._GUEST],
    ["something-else", false, UserRole._GUEST],
  ])("maps access label %s (active: %s) to %s", (label, active, expected) => {
    expect(mapAccessLabelToUserRole(label, active)).toBe(expected);
  });

  it.each([
    ["admin", UserRole._ADMIN],
    ["Coordinator", UserRole._COORDINATOR],
    ["MEMBER", UserRole._MEMBER],
    ["guest", UserRole._GUEST],
    ["presidente", UserRole._GUEST],
  ])("maps role name %s to %s", (name, expected) => {
    expect(mapRoleToUserRole(name)).toBe(expected);
  });

  describe("checkRoles", () => {
    const withRoles = (roles: UserRole[]) => ({ roles }) as User;
    const MEMBERS = [UserRole._MEMBER, UserRole._COORDINATOR, UserRole._ADMIN];

    it("allows anyone when no roles are required", () => {
      expect(checkRoles(null, [])).toBe(true);
    });

    it("lets admins into admin-only pages and keeps everyone else out", () => {
      expect(checkRoles(withRoles([UserRole._ADMIN]), [UserRole._ADMIN])).toBe(true);
      expect(checkRoles(withRoles([UserRole._COORDINATOR]), [UserRole._ADMIN])).toBe(false);
      expect(checkRoles(withRoles([UserRole._MEMBER]), [UserRole._ADMIN])).toBe(false);
      expect(checkRoles(withRoles([UserRole._GUEST]), [UserRole._ADMIN])).toBe(false);
    });

    it("lets any member role into member pages and keeps guests out", () => {
      expect(checkRoles(withRoles([UserRole._MEMBER]), MEMBERS)).toBe(true);
      expect(checkRoles(withRoles([UserRole._COORDINATOR]), MEMBERS)).toBe(true);
      expect(checkRoles(withRoles([UserRole._GUEST]), MEMBERS)).toBe(false);
    });

    it("treats a missing user as a guest", () => {
      expect(checkRoles(null, [UserRole._GUEST])).toBe(true);
      expect(checkRoles(undefined, MEMBERS)).toBe(false);
    });
  });
});

describe("permissions", () => {
  const userWith = (overrides: Partial<User>): User =>
    ({ istid: "ist100001", roles: [UserRole._MEMBER], ...overrides }) as User;

  it("gives each role preset everything the role below it has", () => {
    const [admin, coordinator, member, guest] = [
      UserRole._ADMIN,
      UserRole._COORDINATOR,
      UserRole._MEMBER,
      UserRole._GUEST,
    ].map((r) => new Set(ROLE_PRESETS[r]));

    expect(guest.size).toBe(0);
    expect([...member].every((p) => coordinator.has(p))).toBe(true);
    expect([...coordinator].every((p) => admin.has(p))).toBe(true);
  });

  it("keeps destructive permissions to admins", () => {
    expect(ROLE_PRESETS[UserRole._ADMIN]).toContain("users:delete");
    expect(ROLE_PRESETS[UserRole._COORDINATOR]).not.toContain("users:delete");
    expect(ROLE_PRESETS[UserRole._MEMBER]).not.toContain("users:delete");
  });

  describe("hasPermission", () => {
    const coordinator = userWith({
      permissions: ["shop:read"],
      departmentPermissions: { Contacto: ["events:write"], "Dev-Team": ["photos:write_dept"] },
    });

    it("denies everything without a user", () => {
      expect(hasPermission(null, "shop:read")).toBe(false);
    });

    it("grants global permissions in any department", () => {
      expect(hasPermission(coordinator, "shop:read")).toBe(true);
      expect(hasPermission(coordinator, "shop:read", { department: "Contacto" })).toBe(true);
    });

    it("scopes department permissions to their department", () => {
      expect(hasPermission(coordinator, "events:write", { department: "Contacto" })).toBe(true);
      expect(hasPermission(coordinator, "events:write", { department: "Dev-Team" })).toBe(false);
    });

    it("grants a department permission when no department is asked for", () => {
      expect(hasPermission(coordinator, "events:write")).toBe(true);
      expect(hasPermission(coordinator, "users:delete")).toBe(false);
    });

    it("needs every permission by default and one with match any", () => {
      const both: Permission[] = ["shop:read", "users:delete"];

      expect(hasPermission(coordinator, both)).toBe(false);
      expect(hasPermission(coordinator, both, { match: "any" })).toBe(true);
    });
  });

  it.each([
    [["users:delete"], "admin"],
    [["events:write", "users:delete"], "admin"],
    [["events:checkin"], "coordinator"],
    [["shop:read", "orders:create"], null],
    [[], null],
  ] as [Permission[], string | null][])("labels %j as %s", (permissions, label) => {
    expect(deriveAccessLabel(permissions)).toBe(label);
  });

  it.each([
    ["admin", UserRole._ADMIN],
    ["Coordinator", UserRole._COORDINATOR],
    ["MEMBER", UserRole._MEMBER],
  ])("overrides DEV_ISTID permissions for %s", (devRole, role) => {
    expect(getDevOverridePermissions(devRole)).toEqual(ROLE_PRESETS[role]);
  });

  it("ignores unknown dev roles", () => {
    expect(getDevOverridePermissions("guest")).toBeUndefined();
  });
});
