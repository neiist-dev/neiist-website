const DEV_DB_PORT = "5432";
const DEV_REDIS_PORT = "6379";

const APP_DB_USER = "neiist_app_user";
const APP_DB_PASSWORD = "CHANGE_ME_TO_A_SECURE_PASSWORD";

export function assertTestDatabaseUrl(rawUrl: string): string {
  const url = new URL(rawUrl);
  const port = url.port || DEV_DB_PORT;
  const database = url.pathname.slice(1);
  if (port === DEV_DB_PORT || !database.endsWith("_test")) {
    throw new Error(
      `Refusing to run tests against database "${database}" on port ${port}: ` +
        `expected a database ending in "_test" on a port other than ${DEV_DB_PORT}.`
    );
  }
  return rawUrl;
}

export function assertTestRedisUrl(rawUrl: string): string {
  const port = new URL(rawUrl).port || DEV_REDIS_PORT;
  if (port === DEV_REDIS_PORT)
    throw new Error(`Refusing to run tests against Redis on the dev port ${DEV_REDIS_PORT}.`);
  return rawUrl;
}

function toAppDatabaseUrl(adminUrl: string): string {
  const url = new URL(adminUrl);
  url.username = APP_DB_USER;
  url.password = APP_DB_PASSWORD;
  return url.toString();
}

export const TEST_ADMIN_DATABASE_URL = assertTestDatabaseUrl(
  process.env.TEST_DATABASE_URL || "postgresql://admin:admin@localhost:5433/neiist_test"
);

export const TEST_APP_DATABASE_URL = toAppDatabaseUrl(TEST_ADMIN_DATABASE_URL);

export const TEST_REDIS_URL = assertTestRedisUrl(
  process.env.TEST_REDIS_URL || "redis://localhost:6380"
);

export const TEST_JWT_SECRET = "test-jwt-secret-minimum-32-chars-long";
