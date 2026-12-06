import { devOverrideRole } from "@/utils/userUtils";
import { getDevOverridePermissions, deriveAccessLabel } from "@/lib/security/permissions";
import { Permission } from "@/types/permissions";
import { UserRole, mapRoleToUserRole, mapAccessLabelToUserRole } from "@/types/roles";

export interface User {
  istid: string;
  name: string;
  email: string;
  alternativeEmail?: string | null;
  alternativeEmailVerified: boolean;
  neiistEmail?: string | null;
  outlookCalendarSync?: boolean;
  phone?: string | null;
  preferredContactMethod?: "email" | "alternativeEmail" | "phone";
  photo: string;
  courses: string[];
  roles: UserRole[];
  permissions?: Permission[];
  departmentPermissions?: Record<string, Permission[]>;
  positionName?: string;
  teams?: string[];
  github?: string | null;
  linkedin?: string | null;
  isAnonymized?: boolean;
}

export type UserProfile = Pick<
  User,
  "istid" | "name" | "email" | "alternativeEmail" | "neiistEmail" | "phone" | "courses" | "photo"
>;

export function toUserProfile(user: User): UserProfile {
  return {
    istid: user.istid,
    name: user.name,
    email: user.email,
    alternativeEmail: user.alternativeEmail,
    neiistEmail: user.neiistEmail,
    phone: user.phone,
    courses: user.courses,
    photo: user.photo,
  };
}

export interface dbUser {
  istid: string;
  name: string;
  email: string;
  alt_email?: string;
  neiist_email?: string | null;
  outlook_calendar_sync?: boolean;
  phone?: string | null;
  preferred_contact_method?: "email" | "alt_email" | "phone";
  courses?: string[];
  permissions?: Permission[];
  access_label?: "admin" | "coordinator" | null;
  department_permissions?: Record<string, Permission[]>;
  teams?: string[];
  github?: string;
  linkedin?: string;
  photo?: string | null;
}

function resolveDevAccess(dbUser: dbUser, devRole: string) {
  const roles = [mapRoleToUserRole(devRole)];
  let permissions = getDevOverridePermissions(devRole) ?? dbUser.permissions ?? [];
  let departmentPermissions = dbUser.department_permissions ?? {};

  if (devRole.toLowerCase() === "coordinator") {
    const coordPerms: Permission[] = ["memberships:write_dept", "photos:write_dept"];
    const overriddenDeptPerms = { ...departmentPermissions };
    for (const team of dbUser.teams ?? []) {
      overriddenDeptPerms[team] = Array.from(
        new Set([...(overriddenDeptPerms[team] ?? []), ...coordPerms])
      );
    }
    departmentPermissions = overriddenDeptPerms;
    permissions = permissions.filter((p) => !p.endsWith("_dept"));
  }

  return { roles, permissions, departmentPermissions };
}

function resolveUserAccess(dbUser: dbUser) {
  const devRole = devOverrideRole(dbUser.istid);
  if (devRole) return resolveDevAccess(dbUser, devRole);

  const hasActiveMembership = (dbUser.teams ?? []).length > 0;
  const accessLabel = dbUser.access_label ?? deriveAccessLabel(dbUser.permissions ?? []);
  const role = mapAccessLabelToUserRole(accessLabel, hasActiveMembership);

  return {
    roles: [role],
    permissions: dbUser.permissions ?? [],
    departmentPermissions: dbUser.department_permissions ?? {},
  };
}

export function mapdbUserToUser(dbUser: dbUser): User {
  const { roles, permissions, departmentPermissions } = resolveUserAccess(dbUser);

  return {
    istid: dbUser.istid,
    name: dbUser.name,
    email: dbUser.email,
    alternativeEmail: dbUser.alt_email ?? undefined,
    alternativeEmailVerified: true,
    neiistEmail: dbUser.neiist_email ?? undefined,
    outlookCalendarSync: dbUser.outlook_calendar_sync ?? false,
    phone: dbUser.phone ?? undefined,
    preferredContactMethod:
      dbUser.preferred_contact_method === "alt_email"
        ? "alternativeEmail"
        : (dbUser.preferred_contact_method ?? undefined),
    photo: dbUser.photo || `/api/user/photo/${dbUser.istid}`,
    courses: dbUser.courses ?? [],
    roles,
    permissions,
    departmentPermissions,
    teams: dbUser.teams ?? [],
    github: dbUser.github ?? undefined,
    linkedin: dbUser.linkedin ?? undefined,
    isAnonymized: dbUser.email?.endsWith("@deleted.neiist.pt") ?? false,
  };
}
