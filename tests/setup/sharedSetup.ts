import { vi } from "vitest";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

vi.mock("next/cache", () => ({
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : String(input), "http://localhost");
  if (!LOCAL_HOSTS.has(url.hostname))
    throw new Error(`Blocked external request to ${url.origin}. Mock it with tests/fixtures.`);
  return realFetch(input, init);
};
