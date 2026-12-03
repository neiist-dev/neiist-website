import { describe, expect, it } from "vitest";
import pool from "@/lib/db/connection";
import { getUserNoCache } from "@/lib/db/repositories/user.repository";
import { getRedisClient } from "@/lib/redis/client";
import { getHoldKey, releaseStockHolds, reserveStockHolds } from "@/lib/redis/holds";
import { TEST_PERSONAS } from "../fixtures/testPersonas";

describe("test database", () => {
  it.each(Object.values(TEST_PERSONAS))("resolves $istid to the $role role", async (persona) => {
    const user = await getUserNoCache(persona.istid);

    expect(user?.roles).toEqual([persona.role]);
    expect(user?.teams).toEqual(persona.membership ? [persona.membership.department] : []);
  });

  it("only lets the app use stored procedures", async () => {
    const insufficientPrivilege = { code: "42501" };

    await expect(pool.query("SELECT istid FROM neiist.users")).rejects.toMatchObject(
      insufficientPrivilege
    );
  });
});

describe("test redis", () => {
  const lastUnit = [{ productId: 1, variantId: null, quantity: 1 }];
  const stock = { [getHoldKey(1)]: 1 };

  it("runs the stock hold scripts", async () => {
    expect(await reserveStockHolds("ORDER-A", lastUnit, stock)).toBe(true);
    expect(await reserveStockHolds("ORDER-B", lastUnit, stock)).toBe(false);

    await releaseStockHolds("ORDER-A", lastUnit);

    expect(await reserveStockHolds("ORDER-B", lastUnit, stock)).toBe(true);
  });

  it("starts every test empty", async () => {
    expect(await getRedisClient().dbsize()).toBe(0);
  });
});
