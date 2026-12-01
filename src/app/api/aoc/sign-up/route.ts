import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAuthenticatedUser } from "@/lib/auth";
import { getActiveAocActivity, getAocSignupState, getCurrentAocYear } from "@/lib/aoc/leaderboard";
import { linkAocAccount } from "@/lib/db/repositories/aoc.repository";
import { signUpToEvent } from "@/lib/db/repositories/event.repository";
import { handleApiError } from "@/utils/apiErrorUtils";

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthenticatedUser();
    if (!auth) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const body = await req.json().catch(() => null);
    const rawId = body?.aocId;
    const idStr =
      typeof rawId === "number" ? String(rawId) : typeof rawId === "string" ? rawId.trim() : "";

    if (!/^\d+$/.test(idStr))
      return NextResponse.json({ error: "Invalid Advent of Code ID" }, { status: 400 });

    const aocId = Number(idStr);
    if (!Number.isInteger(aocId) || aocId <= 0 || aocId > 2_147_483_647 || aocId === 4286974)
      return NextResponse.json({ error: "Invalid Advent of Code ID" }, { status: 400 });

    const year = getCurrentAocYear();
    const activity = await getActiveAocActivity(year);
    const signupState = getAocSignupState(activity);
    if (!activity || signupState !== "open")
      return NextResponse.json(
        { error: "Advent of Code sign-ups are currently closed." },
        { status: 403 }
      );

    await linkAocAccount(auth.user.istid, aocId, year);

    await signUpToEvent(activity.id, auth.user.istid, undefined, { aoc_id: aocId });
    revalidatePath("/activities");
    revalidatePath("/my-tickets");
    revalidatePath("/[locale]/aoc", "page");

    return NextResponse.json({
      success: true,
      aocId,
      signedUp: true,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
