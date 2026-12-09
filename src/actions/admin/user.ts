"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { getAuthenticatedUser } from "@/lib/auth";
import { deleteUser, getUser } from "@/lib/db/repositories/user.repository";
import { getUserMemberships } from "@/lib/db/repositories/team.repository";
import { fenixPhotos, userPhotos } from "@/lib/imageStorage";
import { appendGdprTombstone } from "@/lib/security/gdpr";
import { hasPermission } from "@/lib/security/permissions";
import { sendEmail } from "@/lib/email";
import { getAccountDeletionTemplate } from "@/lib/email/templates/auth";
import { removeUserCV, removeUserSweatsSubmissions } from "@/lib/m365/sharepointService";
import { deleteOutlookSyncedEvents } from "@/lib/m365/calendar";
import { isM365Configured } from "@/lib/m365/graph";

export async function deleteUserAction(
  istid: string
): Promise<{ success: boolean; message?: string }> {
  const session = await getAuthenticatedUser();
  if (!session) throw new Error("Not authenticated");

  const currentUser = session.user;
  const canDeleteUsers = hasPermission(currentUser, "users:delete");
  const isSelf = currentUser.istid === istid;

  if (!isSelf && !canDeleteUsers) throw new Error("Insufficient permissions to delete user");

  const existingUser = isSelf ? currentUser : await getUser(istid);
  if (!existingUser) throw new Error("Target user not found");

  const outlookEmailToCleanup =
    existingUser.neiistEmail && existingUser.outlookCalendarSync ? existingUser.neiistEmail : null;

  if ((await getUserMemberships(istid)).length > 0)
    throw new Error("Cannot delete user with active membership");
  const isMember = (await getUserMemberships(istid, false)).length > 0;

  // Written first so a failure aborts the deletion instead of leaving data behind.
  await appendGdprTombstone(istid, isSelf ? "user_request" : `admin:${currentUser.istid}`);
  await fenixPhotos.remove(istid);
  if (!isMember) await userPhotos.remove(istid);

  const { success } = await deleteUser(istid);
  if (!success) throw new Error("Failed to delete user in database");

  if (isM365Configured())
    await Promise.allSettled([
      removeUserCV(istid),
      removeUserSweatsSubmissions(istid),
      outlookEmailToCleanup ? deleteOutlookSyncedEvents(outlookEmailToCleanup) : null,
    ]);

  try {
    await sendEmail({
      to: existingUser.email,
      subject: "Confirmação de Eliminação de Conta - NEIIST",
      html: getAccountDeletionTemplate(existingUser.name),
    });
  } catch (emailError) {
    console.warn("Failed to send account deletion email:", emailError);
  }

  console.warn(
    JSON.stringify({
      event: "user_deleted",
      deleted_by: currentUser.istid,
      was_member: isMember,
      initiated_by: isSelf ? "self" : "admin",
      at: new Date().toISOString(),
    })
  );

  revalidateTag("users", "max");
  revalidateTag("memberships", "max");
  revalidatePath("/about-us");
  revalidatePath("/management");
  revalidatePath("/profile");

  return { success: true, message: "User deleted successfully" };
}
