import { connection, NextResponse } from "next/server";
import { db_query } from "@/lib/db/connection";
import { getRedisClient } from "@/lib/redis/client";

const CHECK_TIMEOUT_MS = 1500;

export async function GET() {
  await connection();

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Health check timeout")), CHECK_TIMEOUT_MS);
  });

  try {
    const checks = Promise.all([db_query("SELECT 1"), getRedisClient().ping()]);
    await Promise.race([checks, timeout]);
    return NextResponse.json({ status: "ready" }, { status: 200 });
  } catch {
    return NextResponse.json({ status: "unhealthy" }, { status: 503 });
  } finally {
    clearTimeout(timer);
  }
}
