process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL || "postgresql://admin:admin@127.0.0.1:5433/neiist_test";
process.env.REDIS_URL = process.env.TEST_REDIS_URL || "redis://127.0.0.1:6380";
process.env.JWT_SECRET = process.env.TEST_JWT_SECRET || "test-jwt-secret-minimum-32-chars-long";
