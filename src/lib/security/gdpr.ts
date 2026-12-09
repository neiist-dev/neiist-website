import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

const TOMBSTONES_FILE = path.join(process.cwd(), "data", "tombstones.jsonl");

/**
 * Appends a blind erasure record (HMAC of the istid, no personal data) to the ledger, used to
 * re-erase users after a database restore. Throws on failure so the caller can abort the deletion.
 */
export async function appendGdprTombstone(istid: string, initiated_by: string): Promise<void> {
  const pepper = process.env.GDPR_TOMBSTONE_SECRET || process.env.JWT_SECRET;
  if (!pepper) throw new Error("GDPR_TOMBSTONE_SECRET or JWT_SECRET is required");

  const tombstone_id = crypto.createHmac("sha256", pepper).update(istid).digest("hex");
  const line = JSON.stringify({ tombstone_id, erased_at: new Date().toISOString(), initiated_by });

  await fs.mkdir(path.dirname(TOMBSTONES_FILE), { recursive: true });
  await fs.appendFile(TOMBSTONES_FILE, `${line}\n`);
}
