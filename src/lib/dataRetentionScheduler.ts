import cron from "node-cron";
import { runBackgroundTask } from "@/lib/backgroundTask";
import { removeDeletedUserOrdersPII } from "@/lib/db/repositories/user.repository";
import { recordRetentionHeartbeat } from "@/lib/telemetry/meters";

// Global guard to only schedule once per process.
declare global {
  var __neiistDataRetentionScheduled: boolean | undefined;
}

/**
 * Monthly 10-year GDPR PII cleanup. Records a heartbeat only on success so
 * alerts can detect a scheduler that stopped running.
 */
export async function runMonthlyRetentionCleanup(): Promise<void> {
  await runBackgroundTask("data-retention", "monthly-pii-cleanup", async () => {
    await removeDeletedUserOrdersPII();
    recordRetentionHeartbeat();
  });
}

function setupDataRetention() {
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  if (globalThis.__neiistDataRetentionScheduled) return;

  globalThis.__neiistDataRetentionScheduled = true;

  // Monthly 10-year GDPR data retention cleanup (1st of every month at 03:00)
  cron.schedule("0 3 1 * *", () => void runMonthlyRetentionCleanup().catch(() => {}), {
    timezone: "Europe/Lisbon",
  });
  console.warn("[data-retention] scheduled monthly (1st of month at 03:00)");
}

setupDataRetention();

export {};
