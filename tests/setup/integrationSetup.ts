import { afterAll, beforeAll, beforeEach } from "vitest";
import pool from "@/lib/db/connection";
import { getRedisClient } from "@/lib/redis/client";

beforeAll(async () => {
  const { rows } = await pool.query<{ name: string }>("SELECT current_database() AS name");
  if (!rows[0].name.endsWith("_test"))
    throw new Error(`Integration tests are connected to "${rows[0].name}", not a test database.`);
});

beforeEach(async () => {
  await getRedisClient().flushdb();
});

afterAll(async () => {
  await Promise.all([pool.end(), getRedisClient().quit()]);
});
