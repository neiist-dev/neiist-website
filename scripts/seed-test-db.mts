import { Client } from "pg";
import { TEST_PERSONAS, type TestPersona } from "../tests/fixtures/testPersonas.ts";
import { TEST_ADMIN_DATABASE_URL } from "../tests/setup/testEnv.ts";

async function seedPersona(client: Client, persona: TestPersona): Promise<boolean> {
  const existing = await client.query("SELECT istid FROM neiist.get_user($1)", [persona.istid]);
  if (existing.rows.length > 0) return false;

  await client.query("SELECT neiist.add_user($1, $2, $3, NULL, NULL, $4)", [
    persona.istid,
    persona.name,
    persona.email,
    persona.courses,
  ]);
  if (persona.membership) {
    await client.query("SELECT neiist.add_membership($1, $2, $3)", [
      persona.istid,
      persona.membership.department,
      persona.membership.role,
    ]);
  }
  return true;
}

async function run() {
  const client = new Client({ connectionString: TEST_ADMIN_DATABASE_URL });
  try {
    await client.connect();
    await client.query("BEGIN");
    for (const persona of Object.values(TEST_PERSONAS)) {
      const created = await seedPersona(client, persona);
      console.log(`${persona.istid} (${persona.role}): ${created ? "seeded" : "already present"}`);
    }
    await client.query("COMMIT");
  } catch (err) {
    console.error("Failed to seed test database:", err);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

void run();
