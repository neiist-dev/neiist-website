// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..", "..", "..");

const INSTRUMENTED_FILES = [
  "src/proxy.ts",
  "src/lib/shop/orders.ts",
  "src/lib/payments/ifthenpay.ts",
  "src/lib/payments/sumup.ts",
  "src/lib/payments/sumupBridge.ts",
  "src/lib/redis/holds.ts",
  "src/lib/redis/worker.ts",
  "src/lib/dataRetentionScheduler.ts",
];

const ALLOWED_ATTRIBUTE_KEYS = new Set([
  "route",
  "outcome",
  "bot",
  "method",
  "status",
  "provider",
  "type",
]);

const ADD_PATTERN = /\.add\(\s*1\s*,\s*\{([^}]*)\}/g;

function attributeKeys(source: string): Array<{ file: string; key: string }> {
  const keys: Array<{ file: string; key: string }> = [];
  for (const match of source.matchAll(ADD_PATTERN)) {
    for (const raw of match[1].split(",")) {
      const [key] = raw.split(":");
      if (key?.trim()) keys.push({ file: "", key: key.trim() });
    }
  }
  return keys;
}

describe("metric attribute cardinality guard", () => {
  it("only uses the approved low-cardinality attribute keys", () => {
    const offenders: string[] = [];

    for (const file of INSTRUMENTED_FILES) {
      const source = readFileSync(join(ROOT, file), "utf8");
      for (const entry of attributeKeys(source)) {
        if (!ALLOWED_ATTRIBUTE_KEYS.has(entry.key)) {
          offenders.push(`${file}: ${entry.key}`);
        }
      }
    }

    expect(offenders).toEqual([]);
  });

  it("never interpolates identifiers into counter attributes", () => {
    const offenders: string[] = [];

    for (const file of INSTRUMENTED_FILES) {
      const source = readFileSync(join(ROOT, file), "utf8");
      for (const match of source.matchAll(ADD_PATTERN)) {
        if (/`/.test(match[1])) offenders.push(file);
      }
    }

    expect(offenders).toEqual([]);
  });
});
