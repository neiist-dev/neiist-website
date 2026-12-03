import { vi } from "vitest";

interface Entry {
  value: string;
  expiresAt: number | null;
}

const strings = new Map<string, Entry>();
const hashes = new Map<string, Map<string, string>>();
const sortedSets = new Map<string, Map<string, number>>();
const streams = new Map<string, Array<[string, string[]]>>();

export function resetMockRedis(): void {
  for (const store of [strings, hashes, sortedSets, streams]) store.clear();
}

function readEntry(key: string): Entry | null {
  const entry = strings.get(key);
  if (!entry) return null;
  if (entry.expiresAt !== null && entry.expiresAt <= Date.now()) {
    strings.delete(key);
    return null;
  }
  return entry;
}

export class MockRedis {
  eval = vi.fn(async (..._args: unknown[]): Promise<unknown> => 1);
  xgroup = vi.fn(async (..._args: unknown[]): Promise<string> => "OK");
  xreadgroup = vi.fn(async (..._args: unknown[]): Promise<unknown> => null);
  xautoclaim = vi.fn(async (..._args: unknown[]): Promise<unknown> => null);
  xack = vi.fn(async (..._args: unknown[]): Promise<number> => 1);

  on(): this {
    return this;
  }

  disconnect(): void {}

  async get(key: string): Promise<string | null> {
    return readEntry(key)?.value ?? null;
  }

  async set(key: string, value: string, ...options: Array<string | number>): Promise<"OK" | null> {
    if (options.includes("NX") && readEntry(key)) return null;
    const exIndex = options.indexOf("EX");
    const expiresAt = exIndex >= 0 ? Date.now() + Number(options[exIndex + 1]) * 1000 : null;
    strings.set(key, { value: String(value), expiresAt });
    return "OK";
  }

  async del(...keys: string[]): Promise<number> {
    return keys.filter((key) =>
      [strings, hashes, sortedSets, streams].map((store) => store.delete(key)).includes(true)
    ).length;
  }

  async expire(key: string, seconds: number): Promise<number> {
    const entry = readEntry(key);
    if (!entry) return 0;
    entry.expiresAt = Date.now() + seconds * 1000;
    return 1;
  }

  async ttl(key: string): Promise<number> {
    const entry = readEntry(key);
    if (!entry) return -2;
    return entry.expiresAt === null ? -1 : Math.ceil((entry.expiresAt - Date.now()) / 1000);
  }

  async hset(key: string, field: string, value: string): Promise<number> {
    const hash = hashes.get(key) ?? new Map<string, string>();
    const isNew = !hash.has(field);
    hashes.set(key, hash.set(field, value));
    return isNew ? 1 : 0;
  }

  async zadd(key: string, score: number, member: string): Promise<number> {
    const set = sortedSets.get(key) ?? new Map<string, number>();
    const isNew = !set.has(member);
    sortedSets.set(key, set.set(member, score));
    return isNew ? 1 : 0;
  }

  async zrem(key: string, member: string): Promise<number> {
    return sortedSets.get(key)?.delete(member) ? 1 : 0;
  }

  async xadd(key: string, ...args: Array<string | number>): Promise<string> {
    const stream = streams.get(key) ?? [];
    const id = `${Date.now()}-${stream.length}`;
    stream.push([id, args.slice(args.indexOf("*") + 1).map(String)]);
    streams.set(key, stream);
    return id;
  }
}
