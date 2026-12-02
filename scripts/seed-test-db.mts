import { Client } from "pg";
import { testPersonas } from "../tests/fixtures/testPersonas.ts";

const connectionString =
  process.env.TEST_DATABASE_URL || "postgresql://admin:admin@localhost:5433/neiist_test";
const client = new Client({ connectionString });

try {
  await client.connect();

  const { rows } = await client.query<{ database_name: string }>(
    "SELECT current_database() AS database_name"
  );
  if (rows[0].database_name !== "neiist_test") {
    throw new Error("The test seeder requires a database named neiist_test.");
  }

  await client.query("BEGIN");

  try {
    await client.query("SELECT pg_advisory_xact_lock(hashtext('neiist.seed-test-db'))");

    for (const { istid, name, email, membership } of Object.values(testPersonas)) {
      await client.query(
        `SELECT neiist.add_user($1, $2, $3, NULL, NULL, NULL)
         WHERE NOT EXISTS (SELECT 1 FROM neiist.users WHERE istid = $1)`,
        [istid, name, email]
      );

      // Docker's init.sql already creates these departments and roles.
      if (membership) {
        await client.query(
          `SELECT neiist.add_membership($1, $2, $3, DATE '2000-01-01')
           WHERE NOT EXISTS (
             SELECT 1 FROM neiist.membership
             WHERE user_istid = $1 AND department_name = $2 AND role_name = $3
               AND from_date = DATE '2000-01-01'
           )`,
          [istid, membership.department, membership.role]
        );
      }
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }

  console.log("Seeded test personas in neiist_test.");
} finally {
  await client.end();
}
