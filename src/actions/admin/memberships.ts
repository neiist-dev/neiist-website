"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requirePermission } from "@/lib/auth";
import { hasPermission } from "@/lib/security/permissions";
import {
  addMembership,
  concludeMembership,
  deleteMembership,
  getAllDepartmentRoles,
  getUserMemberships,
} from "@/lib/db/repositories/team.repository";
import { getUser } from "@/lib/db/repositories/user.repository";
import type { Membership } from "@/types/memberships";
import type { User, UserProfile } from "@/types/user";

async function assertCanManageMembership(
  user: User,
  targetUserNumber: string,
  departmentName: string,
  roleName: string
) {
  if (hasPermission(user, "memberships:write_global")) return;

  const [allRoles, targetUser] = await Promise.all([
    getAllDepartmentRoles(),
    getUser(targetUserNumber),
  ]);
  const targetRole = allRoles.find(
    (role) => role.department_name === departmentName && role.role_name === roleName
  );
  const requiredPermissions = [
    ...(targetRole?.permissions ?? []),
    ...(targetUser?.permissions ?? []),
    ...(targetUser?.departmentPermissions?.[departmentName] ?? []),
  ];

  if (!hasPermission(user, requiredPermissions, { department: departmentName }))
    throw new Error("Insufficient permissions to manage this membership");
}

export async function addMembershipAction(params: {
  userNumber: string;
  departmentName: string;
  roleName: string;
  fromDate?: string;
  toDate?: string;
}) {
  const { user } = await requirePermission(["memberships:write_global", "memberships:write_dept"], {
    department: params.departmentName,
    match: "any",
  });

  await assertCanManageMembership(user, params.userNumber, params.departmentName, params.roleName);

  const success = await addMembership(
    params.userNumber,
    params.departmentName,
    params.roleName,
    params.fromDate,
    params.toDate
  );
  if (!success) throw new Error("Failed to add membership");

  revalidateTag("memberships", "max");
  revalidateTag("academic_years", "max");
  revalidateTag("users", "max");
  revalidatePath("/about-us");
  revalidatePath("/management");
  return { success: true };
}

export async function concludeMembershipAction(params: {
  userNumber: string;
  departmentName: string;
  roleName: string;
  fromDate: string;
}) {
  const { userNumber, departmentName, roleName, fromDate } = params;

  if (!userNumber || !departmentName || !roleName || !fromDate)
    throw new Error("Missing membership details to conclude");

  const { user } = await requirePermission(["memberships:write_global", "memberships:write_dept"], {
    department: departmentName,
    match: "any",
  });

  await assertCanManageMembership(user, userNumber, departmentName, roleName);

  const success = await concludeMembership(userNumber, departmentName, roleName, fromDate);
  if (!success) throw new Error("Failed to conclude membership");

  revalidateTag("memberships", "max");
  revalidateTag("users", "max");
  revalidatePath("/about-us");
  revalidatePath("/management");
  return { success: true };
}

export async function deleteMembershipAction(params: {
  userNumber: string;
  departmentName: string;
  roleName: string;
  fromDate: string;
}) {
  const { userNumber, departmentName, roleName, fromDate } = params;

  if (!userNumber || !departmentName || !roleName || !fromDate)
    throw new Error("Missing membership details to delete");

  await requirePermission("memberships:delete");

  const success = await deleteMembership(userNumber, departmentName, roleName, fromDate);
  if (!success) throw new Error("Failed to delete membership");

  revalidateTag("memberships", "max");
  revalidateTag("academic_years", "max");
  revalidateTag("users", "max");
  revalidatePath("/about-us");
  revalidatePath("/management");
  return { success: true };
}

export async function getMemberHistoryAction(istid: string): Promise<{
  user: UserProfile | null;
  memberships: Membership[];
}> {
  await requirePermission(
    ["memberships:read", "memberships:write_dept", "memberships:write_global"],
    {
      match: "any",
    }
  );

  const [fullUser, memberships] = await Promise.all([
    getUser(istid),
    getUserMemberships(istid, false),
  ]);

  const user: UserProfile | null = fullUser
    ? {
        istid: fullUser.istid,
        name: fullUser.name,
        email: fullUser.email,
        alternativeEmail: fullUser.alternativeEmail,
        neiistEmail: fullUser.neiistEmail,
        phone: fullUser.phone,
        courses: fullUser.courses,
        photo: fullUser.photo,
      }
    : null;

  return { user, memberships };
}
