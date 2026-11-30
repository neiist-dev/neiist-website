import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { getActiveAocActivity, getAocSignupState, getCurrentAocYear } from "@/lib/aoc/leaderboard";
import { getUserAocAccount } from "@/lib/db/repositories/aoc.repository";
import { handleApiError } from "@/utils/apiErrorUtils";

export async function GET() {
  try {
    const auth = await getAuthenticatedUser();
    if (!auth) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const year = getCurrentAocYear();
    const [account, activity] = await Promise.all([
      getUserAocAccount(auth.user.istid),
      getActiveAocActivity(year),
    ]);

    const signupState = getAocSignupState(activity);
    const joinCode = signupState === "open" ? process.env.AOC_JOIN_CODE?.trim() || null : null;
    const isSignedUp = Boolean(activity?.subscribers.includes(auth.user.istid));

    return NextResponse.json({
      joinCode,
      aocId: account?.aocId ?? null,
      isSignedUp,
      signupState,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
