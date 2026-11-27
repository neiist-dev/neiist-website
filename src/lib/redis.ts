import { Redis } from "ioredis";

// Kept on globalThis so dev hot reloads don't open a new connection on every change
const globalForRedis = globalThis as typeof globalThis & { neiistRedis?: Redis };

export function getRedis(): Redis {
  if (globalForRedis.neiistRedis) return globalForRedis.neiistRedis;

  const url = process.env.REDIS_URL;
  if (!url) throw new Error("REDIS_URL is not set");

  const client = new Redis(url, {
    lazyConnect: true, // only connects on the first command
    maxRetriesPerRequest: 1, // fail fast instead of hanging the page when Redis is down
    connectTimeout: 5_000,
  });
  client.on("error", (error) => console.error("[redis]", error.message));

  globalForRedis.neiistRedis = client;
  return client;
}
