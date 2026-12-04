import { describe, expect, it } from "vitest";
import {
  deriveAccessLabel,
  getDevOverridePermissions,
  hasPermission,
  ROLE_PRESETS,
} from "@/lib/security/permissions";
import { type Permission, PERMISSIONS } from "@/types/permissions";
import {
  checkRoles,
  mapAccessLabelToUserRole,
  mapRoleToUserRole,
  ROLE_HIERARCHY,
  UserRole,
} from "@/types/roles";
import type { User } from "@/types/user";

const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as Permission[];

const ADMIN_ONLY: Permission[] = [
  "departments:write",
  "departments:delete",
  "roles:write",
  "roles:delete",
  "memberships:write_global",
  "memberships:delete",
  "users:delete",
  "orders:delete",
  "events:delete",
];

const COORDINATOR_LEVEL: Permission[] = [
  "memberships:write_dept",
  "photos:write_dept",
  "events:write",
  "events:checkin",
];

const userWith = (overrides: Partial<User>): User =>
  ({ istid: "ist100001", roles: [UserRole._MEMBER], ...overrides }) as User;

describe("deriveAccessLabel", () => {
  it.each(ADMIN_ONLY)("labels %s as admin", (permission) => {
    expect(deriveAccessLabel([permission])).toBe("admin");
  });

  it("prefers admin over coordinator capabilities", () => {
    expect(deriveAccessLabel([...COORDINATOR_LEVEL, "users:delete"])).toBe("admin");
  });

  it.each(COORDINATOR_LEVEL)("labels %s as coordinator", (permission) => {
    expect(deriveAccessLabel(["shop:read", permission])).toBe("coordinator");
  });

  it.each<[string, Permission[]]>([
    ["member actions", ["orders:create", "orders:deliver", "pos:access"]],
    ["read-only access", ["events:read", "voting:read", "memberships:read"]],
    ["global writes below admin", ["users:write", "photos:write_global", "voting:write"]],
    ["nothing", []],
  ])("labels %s as null", (_, permissions) => {
    expect(deriveAccessLabel(permissions)).toBeNull();
  });

  it("matches each role preset", () => {
    expect(deriveAccessLabel(ROLE_PRESETS[UserRole._ADMIN])).toBe("admin");
    expect(deriveAccessLabel(ROLE_PRESETS[UserRole._COORDINATOR])).toBe("coordinator");
    expect(deriveAccessLabel(ROLE_PRESETS[UserRole._MEMBER])).toBeNull();
    expect(deriveAccessLabel(ROLE_PRESETS[UserRole._GUEST])).toBeNull();
  });
});

describe("hasPermission", () => {
  const divulgacaoCoordinator = userWith({
    roles: [UserRole._COORDINATOR],
    permissions: ["shop:read"],
    departmentPermissions: {
      Divulgação: ["memberships:write_dept", "photos:write_dept"],
      Contacto: ["events:write"],
    },
  });

  it.each([null, undefined])("denies everything for a %s user", (user) => {
    expect(hasPermission(user, "shop:read")).toBe(false);
    expect(hasPermission(user, [], { match: "any" })).toBe(false);
  });

  it("grants global permissions in any department", () => {
    const admin = userWith({ permissions: ["memberships:write_dept"] });
    expect(hasPermission(admin, "memberships:write_dept")).toBe(true);
    expect(hasPermission(admin, "memberships:write_dept", { department: "Dev-Team" })).toBe(true);
  });

  it("grants department permissions in their own department", () => {
    expect(
      hasPermission(divulgacaoCoordinator, "memberships:write_dept", { department: "Divulgação" })
    ).toBe(true);
  });

  it("denies managing another department", () => {
    expect(
      hasPermission(divulgacaoCoordinator, "memberships:write_dept", { department: "Dev-Team" })
    ).toBe(false);
    expect(hasPermission(divulgacaoCoordinator, "events:write", { department: "Divulgação" })).toBe(
      false
    );
  });

  it("grants a department permission when no department is asked for", () => {
    expect(hasPermission(divulgacaoCoordinator, "events:write")).toBe(true);
    expect(hasPermission(divulgacaoCoordinator, "users:delete")).toBe(false);
  });

  it("denies a user with no permissions at all", () => {
    expect(hasPermission(userWith({}), "shop:read")).toBe(false);
    expect(hasPermission(userWith({}), "shop:read", { department: "Dev-Team" })).toBe(false);
  });

  it("needs every permission by default and one with match any", () => {
    const both: Permission[] = ["shop:read", "users:delete"];

    expect(hasPermission(divulgacaoCoordinator, both)).toBe(false);
    expect(hasPermission(divulgacaoCoordinator, both, { match: "any" })).toBe(true);
    expect(
      hasPermission(divulgacaoCoordinator, ["shop:read", "photos:write_dept"], {
        department: "Divulgação",
      })
    ).toBe(true);
  });
});

describe("ROLE_PRESETS", () => {
  const presets = {
    admin: new Set(ROLE_PRESETS[UserRole._ADMIN]),
    coordinator: new Set(ROLE_PRESETS[UserRole._COORDINATOR]),
    member: new Set(ROLE_PRESETS[UserRole._MEMBER]),
    guest: new Set(ROLE_PRESETS[UserRole._GUEST]),
  };

  it("gives admins every permission", () => {
    expect([...presets.admin].sort()).toEqual([...ALL_PERMISSIONS].sort());
  });

  it("gives coordinators their department and shop permissions", () => {
    expect([...presets.coordinator].sort()).toEqual(
      [
        "departments:read",
        "roles:read",
        "memberships:read",
        "memberships:write_dept",
        "photos:write_dept",
        "shop:read",
        "shop:write",
        "pos:access",
        "pos:manage",
        "pos:guest_checkout",
        "orders:read",
        "orders:read_customer",
        "orders:create",
        "orders:write",
        "orders:deliver",
        "orders:override",
        "voting:read",
        "events:read",
        "events:write",
        "events:checkin",
      ].sort()
    );
  });

  it("gives members the counter permissions only", () => {
    expect([...presets.member].sort()).toEqual(
      [
        "orders:read_customer",
        "orders:deliver",
        "orders:create",
        "pos:access",
        "pos:guest_checkout",
      ].sort()
    );
  });

  it("gives guests nothing", () => {
    expect(presets.guest.size).toBe(0);
  });

  it("gives each role everything the role below it has", () => {
    expect([...presets.member].every((p) => presets.coordinator.has(p))).toBe(true);
    expect([...presets.coordinator].every((p) => presets.admin.has(p))).toBe(true);
  });

  it("keeps admin-only permissions out of the lower presets", () => {
    for (const permission of ADMIN_ONLY) {
      expect(presets.coordinator.has(permission)).toBe(false);
      expect(presets.member.has(permission)).toBe(false);
    }
  });

  it("only lists known permissions, without duplicates", () => {
    for (const preset of Object.values(ROLE_PRESETS)) {
      expect(preset.every((p) => p in PERMISSIONS)).toBe(true);
      expect(new Set(preset).size).toBe(preset.length);
    }
  });
});

describe("getDevOverridePermissions", () => {
  it.each([
    ["admin", UserRole._ADMIN],
    ["Coordinator", UserRole._COORDINATOR],
    ["MEMBER", UserRole._MEMBER],
  ])("uses the %s preset", (devRole, role) => {
    expect(getDevOverridePermissions(devRole)).toEqual(ROLE_PRESETS[role]);
  });

  it.each(["guest", "", "superuser"])("ignores %j", (devRole) => {
    expect(getDevOverridePermissions(devRole)).toBeUndefined();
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
    ["admin", true, UserRole._ADMIN],
    ["coordinator", false, UserRole._COORDINATOR],
    [null, true, UserRole._MEMBER],
    [undefined, true, UserRole._MEMBER],
    [null, false, UserRole._GUEST],
    ["something-else", false, UserRole._GUEST],
  ])("maps access label %s (active: %s) to %s", (label, active, expected) => {
    expect(mapAccessLabelToUserRole(label, active)).toBe(expected);
  });

  it("maps a derived access label back to the matching role", () => {
    for (const role of [UserRole._ADMIN, UserRole._COORDINATOR, UserRole._MEMBER]) {
      expect(mapAccessLabelToUserRole(deriveAccessLabel(ROLE_PRESETS[role]), true)).toBe(role);
    }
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
