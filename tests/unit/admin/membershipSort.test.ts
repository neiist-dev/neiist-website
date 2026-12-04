import { describe, expect, it } from "vitest";
import type { Permission } from "@/types/permissions";
import type { Membership } from "@/types/memberships";
import type { RoleItem } from "@/types/roles";
import { compareMandatePower, getRolePower } from "@/utils/membershipSortUtils";

const role = (
  department_name: string,
  role_name: string,
  access_label: RoleItem["access_label"],
  permissions: Permission[] = []
): RoleItem => ({ department_name, role_name, access_label, permissions, active: true });

const ROLES: RoleItem[] = [
  role("Direção", "Presidente", "admin", ["users:delete", "roles:write", "orders:delete"]),
  role("Direção", "Vogal", "admin", ["users:delete"]),
  role("Dev-Team", "Coordenador", "coordinator", ["events:write", "photos:write_dept"]),
  role("Contacto", "Coordenador", "coordinator", ["events:write"]),
  role("Contacto", "Membro", null, ["orders:create"]),
];

let nextId = 0;
const mandate = (overrides: Partial<Membership>): Membership => ({
  id: `mandate-${nextId++}`,
  userNumber: "ist100001",
  userName: "Test Admin",
  departmentName: "Contacto",
  roleName: "Membro",
  startDate: "2024-09-01",
  isActive: true,
  userEmail: "ist100001@test.neiist.local",
  userPhoto: "/api/user/photo/ist100001",
  ...overrides,
});

const sortMandates = (mandates: Membership[]) =>
  [...mandates].sort((a, b) => compareMandatePower(a, b, ROLES)).map((m) => m.id);

describe("getRolePower", () => {
  it("weights the access level first, then the permission count", () => {
    expect(getRolePower("Direção", "Presidente", ROLES)).toBe(100 * 100 + 3);
    expect(getRolePower("Dev-Team", "Coordenador", ROLES)).toBe(80 * 100 + 2);
    expect(getRolePower("Contacto", "Membro", ROLES)).toBe(40 * 100 + 1);
  });

  it("returns 0 for a role it does not know", () => {
    expect(getRolePower("Contacto", "Presidente", ROLES)).toBe(0);
    expect(getRolePower("Extinct Team", "Membro", ROLES)).toBe(0);
  });

  it("matches roles that only carry the department field", () => {
    const roles: RoleItem[] = [
      { department: "Contacto", role_name: "Membro", active: true, access_label: null },
    ];

    expect(getRolePower("Contacto", "Membro", roles)).toBe(40 * 100);
  });
});

describe("compareMandatePower", () => {
  it("puts active mandates before concluded ones", () => {
    const concludedPresident = mandate({
      id: "concluded-president",
      departmentName: "Direção",
      roleName: "Presidente",
      isActive: false,
      endDate: "2024-08-31",
    });
    const activeMember = mandate({ id: "active-member" });

    expect(sortMandates([concludedPresident, activeMember])).toEqual([
      "active-member",
      "concluded-president",
    ]);
  });

  it("orders by access level: admin, then coordinator, then member", () => {
    const member = mandate({ id: "member" });
    const coordinator = mandate({ id: "coordinator", roleName: "Coordenador" });
    const admin = mandate({ id: "admin", departmentName: "Direção", roleName: "Vogal" });

    expect(sortMandates([member, coordinator, admin])).toEqual(["admin", "coordinator", "member"]);
  });

  it("breaks ties within an access level by permission count", () => {
    const vogal = mandate({ id: "vogal", departmentName: "Direção", roleName: "Vogal" });
    const president = mandate({
      id: "president",
      departmentName: "Direção",
      roleName: "Presidente",
    });

    expect(sortMandates([vogal, president])).toEqual(["president", "vogal"]);
  });

  it("puts unknown roles last", () => {
    const unknown = mandate({ id: "unknown", roleName: "Antigo Cargo" });
    const member = mandate({ id: "member" });

    expect(sortMandates([unknown, member])).toEqual(["member", "unknown"]);
  });

  it("puts the most recent mandate first when power is equal", () => {
    const older = mandate({ id: "older", startDate: "2022-09-01", isActive: false });
    const newer = mandate({ id: "newer", startDate: "2023-09-01", isActive: false });
    const missing = mandate({ id: "missing", startDate: "", isActive: false });

    expect(sortMandates([older, missing, newer])).toEqual(["newer", "older", "missing"]);
  });

  it("sorts a mixed history by status, then power, then recency", () => {
    const history = [
      mandate({ id: "2022 member", startDate: "2022-09-01", isActive: false }),
      mandate({ id: "2024 member", startDate: "2024-09-01" }),
      mandate({
        id: "2023 president",
        departmentName: "Direção",
        roleName: "Presidente",
        startDate: "2023-09-01",
        isActive: false,
      }),
      mandate({ id: "2024 coordinator", roleName: "Coordenador", startDate: "2024-09-01" }),
      mandate({ id: "2023 member", startDate: "2023-09-01", isActive: false }),
    ];

    expect(sortMandates(history)).toEqual([
      "2024 coordinator",
      "2024 member",
      "2023 president",
      "2023 member",
      "2022 member",
    ]);
  });
});
