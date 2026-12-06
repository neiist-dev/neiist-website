import { NextRequest, NextResponse } from "next/server";
import { verifyPermission } from "@/lib/auth";
import { markEventAttendanceBatch } from "@/lib/db/repositories/event.repository";
import { handleApiError } from "@/utils/apiErrorUtils";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await verifyPermission("events:checkin");
  if (auth.error) return auth.error;

  const { id } = await params;
  try {
    const { items } = await request.json();
    if (!Array.isArray(items))
      return NextResponse.json({ error: "Invalid payload: items array required" }, { status: 400 });

    const results: Array<{
      ticketCodeOrIstid: string;
      success: boolean;
      alreadyCheckedIn?: boolean;
      error?: string;
    }> = [];

    const CHUNK_SIZE = 50;
    for (let i = 0; i < items.length; i += CHUNK_SIZE) {
      const chunk = items.slice(i, i + CHUNK_SIZE);
      const batchInputs: Array<{
        ticketCodeOrIstid: string;
        checkedInAt?: string | number | null;
      }> = [];
      for (const item of chunk as Array<{
        ticketCodeOrIstid?: string;
        ticketCode?: string;
        code?: string;
        checkedInAt?: string | number | null;
      }>) {
        const code = item.ticketCodeOrIstid || item.ticketCode || item.code;
        if (code)
          batchInputs.push({
            ticketCodeOrIstid: code,
            checkedInAt: item.checkedInAt ?? null,
          });
      }

      if (batchInputs.length > 0) {
        try {
          const batchResults = await markEventAttendanceBatch(id, batchInputs, auth.user.istid);
          results.push(...batchResults);
        } catch (err) {
          for (const input of batchInputs) {
            results.push({
              ticketCodeOrIstid: input.ticketCodeOrIstid,
              success: false,
              error: err instanceof Error ? err.message : String(err),
            });
          }
        }
      }

      if (i + CHUNK_SIZE < items.length) await new Promise((resolve) => setImmediate(resolve));
    }

    const syncedCount = results.filter((r) => r.success || r.alreadyCheckedIn).length;

    return NextResponse.json({
      success: syncedCount === items.length,
      syncedCount,
      results,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
