"use client";

import { useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabItem, ColorfulText } from "@neiist/ui";
import { hasPermission } from "@/lib/security/permissions";
import type { User } from "@/types/user";
import type { Membership, Description } from "@/types/memberships";
import type { RoleItem } from "@/types/roles";
import type { Dictionary } from "@/i18n/dictionaries";
import MembershipsTab from "@/components/management/MembershipsTab";
import DepartmentsTab from "@/components/management/DepartmentsTab";
import RolesTab from "@/components/management/RolesTab";
import UsersTab from "@/components/management/UsersTab";
import styles from "@/styles/pages/Management.module.css";

export interface ManagementConsoleProps {
  currentUser: User;
  users: User[];
  totalUsers: number;
  teams: Array<{ name: string; description: Description; active: boolean }>;
  adminBodies: Array<{ name: string; active: boolean }>;
  memberships: Membership[];
  departments: Array<{
    name: string;
    active: boolean;
    department_type?: string;
    display_order?: number | null;
    memberCount: number;
    totalMemberCount: number;
  }>;
  roles: RoleItem[];
  rolePositions: Record<string, number>;
  academicYears: string[];
  currentAcademicYear: string;
  selectedYear: string;
  coordinatorDepartments: string[];
  initialTab?: string;
  dict: Dictionary;
}

export default function ManagementConsole({
  currentUser,
  users,
  totalUsers,
  teams,
  adminBodies,
  memberships,
  departments,
  roles,
  rolePositions,
  academicYears,
  currentAcademicYear,
  selectedYear,
  coordinatorDepartments,
  initialTab = "memberships",
  dict,
}: ManagementConsoleProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const canManageMemberships =
    hasPermission(currentUser, "memberships:write_global") ||
    hasPermission(currentUser, "memberships:write_dept");

  const canDeleteMemberships = hasPermission(currentUser, "memberships:delete");

  const canManagePhotos =
    canManageMemberships ||
    hasPermission(currentUser, "photos:write_global") ||
    hasPermission(currentUser, "photos:write_dept");

  const canWriteDepartments = hasPermission(currentUser, "departments:write");
  const canDeleteDepartments = hasPermission(currentUser, "departments:delete");

  const canWriteRoles = hasPermission(currentUser, "roles:write");
  const canDeleteRoles = hasPermission(currentUser, "roles:delete");

  const canManageUsers = hasPermission(currentUser, "users:write");

  const currentTab = searchParams.get("tab") || initialTab || "memberships";

  const handleTabChange = (newTabId: string) => {
    const params = new URLSearchParams(searchParams ? searchParams.toString() : "");
    params.set("tab", newTabId);
    router.replace(`?${params.toString()}`, { scroll: false });
  };

  const isCoordOnly =
    !canWriteDepartments && !canDeleteDepartments && !canWriteRoles && !canDeleteRoles;

  const tabs: TabItem[] = useMemo(() => {
    const items: TabItem[] = [];
    const activeDepartments = departments.filter((department) => department.active);

    // Memberships tab
    if (
      hasPermission(currentUser, "memberships:read") ||
      hasPermission(currentUser, "memberships:write_dept") ||
      hasPermission(currentUser, "memberships:write_global") ||
      hasPermission(currentUser, "memberships:delete") ||
      hasPermission(currentUser, "photos:write_dept") ||
      hasPermission(currentUser, "photos:write_global")
    ) {
      items.push({
        id: "memberships",
        name: isCoordOnly
          ? dict.admin.management.tab_memberships_coord
          : dict.admin.management.tab_memberships_admin,
        content: (
          <MembershipsTab
            initialMemberships={memberships}
            academicYears={academicYears}
            currentAcademicYear={currentAcademicYear}
            selectedYear={selectedYear}
            departments={departments}
            roles={roles}
            rolePositions={rolePositions}
            canManageMemberships={canManageMemberships}
            canDeleteMemberships={canDeleteMemberships}
            canManagePhotos={canManagePhotos}
            coordinatorDepartments={coordinatorDepartments}
            dict={dict}
          />
        ),
      });
    }

    // Departments tab
    if (
      hasPermission(currentUser, "departments:read") ||
      hasPermission(currentUser, "departments:write") ||
      hasPermission(currentUser, "departments:delete")
    ) {
      items.push({
        id: "departments",
        name: dict.admin.management.tab_departments,
        content: (
          <DepartmentsTab
            teams={teams}
            adminBodies={adminBodies}
            departments={departments}
            canWriteDepartments={canWriteDepartments}
            canDeleteDepartments={canDeleteDepartments}
            dict={dict}
          />
        ),
      });
    }

    // Roles tab
    if (
      hasPermission(currentUser, "roles:read") ||
      hasPermission(currentUser, "roles:write") ||
      hasPermission(currentUser, "roles:delete")
    ) {
      items.push({
        id: "roles",
        name: dict.admin.management.tab_roles,
        content: (
          <RolesTab
            departments={activeDepartments}
            initialRoles={roles}
            initialRolePositions={rolePositions}
            academicYears={academicYears}
            currentAcademicYear={currentAcademicYear}
            selectedYear={selectedYear}
            memberships={memberships}
            canWriteRoles={canWriteRoles}
            canDeleteRoles={canDeleteRoles}
            dict={dict}
          />
        ),
      });
    }

    // Users tab
    if (
      hasPermission(currentUser, "users:read") ||
      hasPermission(currentUser, "users:write") ||
      hasPermission(currentUser, "users:delete")
    ) {
      items.push({
        id: "users",
        name: dict.admin.management.tab_users,
        content: (
          <UsersTab
            users={users}
            totalUsers={totalUsers}
            canManageUsers={canManageUsers}
            dict={dict}
          />
        ),
      });
    }

    return items;
  }, [
    currentUser,
    memberships,
    academicYears,
    currentAcademicYear,
    selectedYear,
    users,
    departments,
    roles,
    rolePositions,
    canManageMemberships,
    canDeleteMemberships,
    canManagePhotos,
    coordinatorDepartments,
    dict,
    teams,
    adminBodies,
    canWriteDepartments,
    canDeleteDepartments,
    canWriteRoles,
    canDeleteRoles,
    totalUsers,
    canManageUsers,
    isCoordOnly,
  ]);

  const activeTabId = tabs.some((t) => t.id === currentTab)
    ? currentTab
    : tabs[0]?.id || "memberships";

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <ColorfulText as="h1" className={styles.title} text={dict.admin.management.title} />
        <p className={styles.subtitle}>
          {!isCoordOnly
            ? dict.admin.management.subtitle_admin
            : dict.admin.management.subtitle_coord}
        </p>
      </header>
      <Tabs tabs={tabs} value={activeTabId} onChange={handleTabChange} />
    </main>
  );
}
