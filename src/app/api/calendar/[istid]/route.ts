import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import {
  getOrCreatePublicCalendar,
  getOrCreateUserCalendar,
  getAddCalendarLink,
} from "@/lib/google/calendar";
import { checkRoles, UserRole } from "@/types/roles";
import { getFirstAndLastName } from "@/utils/userUtils";
import { triggerDebouncedCalendarSync } from "@/lib/redis/queue";
import { handleApiError } from "@/utils/apiErrorUtils";
import { validateIstId } from "@/utils/apiValidationUtils";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ istid: string }> }
) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const { user } = auth;

  const [istid, error] = validateIstId((await params).istid);
  if (error) return error;

  if (user.istid !== istid)
    return NextResponse.json({ error: "Unauthorized access" }, { status: 403 });

  try {
    const isMember = checkRoles(user, [UserRole._MEMBER, UserRole._COORDINATOR, UserRole._ADMIN]);

    if (!isMember) {
      const publicCal = await getOrCreatePublicCalendar();
      if (!publicCal) return NextResponse.json({ addCalendarLink: "" });

      if (publicCal.created) await triggerDebouncedCalendarSync("manual", 500);

      return NextResponse.json({
        calendarId: publicCal.calendarId,
        calendarName: "NEIIST",
        addCalendarLink: await getAddCalendarLink(publicCal.calendarId),
        eventsSynced: 0,
      });
    }

    if (!user.email)
      return NextResponse.json({ error: "User not found or missing email" }, { status: 404 });

    const calendarName = `NEIIST-${getFirstAndLastName(user.name)}`;
    const calendarId = await getOrCreateUserCalendar(istid, user.name);
    if (!calendarId) return NextResponse.json({ addCalendarLink: "" });

    await triggerDebouncedCalendarSync("manual", 500);

    return NextResponse.json({
      calendarId,
      calendarName,
      addCalendarLink: await getAddCalendarLink(calendarId),
      eventsSynced: 0,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
