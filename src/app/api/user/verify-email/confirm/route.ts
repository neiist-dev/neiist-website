import { NextRequest, NextResponse } from "next/server";
import {
  getEmailVerification,
  deleteEmailVerification,
  updateUser,
} from "@/lib/db/repositories/user.repository";
import { handleApiError } from "@/utils/apiErrorUtils";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || req.url;

  const destination = token
    ? `/email-confirmation?token=${encodeURIComponent(token)}`
    : "/email-confirmation";

  return NextResponse.redirect(new URL(destination, baseUrl));
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const token = typeof body?.token === "string" ? body.token.trim() : "";
    if (!token) return NextResponse.json({ error: "Missing token" }, { status: 400 });

    const record = await getEmailVerification(token);
    if (!record) return NextResponse.json({ error: "Invalid token" }, { status: 400 });

    if (new Date(record.expires_at) < new Date()) {
      await deleteEmailVerification(token);
      return NextResponse.json({ error: "Expired token" }, { status: 400 });
    }

    await updateUser(record.istid, { alternativeEmail: record.email });
    await deleteEmailVerification(token);

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
