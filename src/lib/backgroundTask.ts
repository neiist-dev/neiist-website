export async function runBackgroundTask(
  scope: string,
  name: string,
  task: () => Promise<string | void>
): Promise<void> {
  const startedAt = Date.now();
  try {
    const detail = await task();
    const ms = Date.now() - startedAt;
    console.warn(`[${scope}] ${name} completed in ${ms}ms${detail ? ` (${detail})` : ""}`);
  } catch (error) {
    const ms = Date.now() - startedAt;
    console.error(`[${scope}] ${name} failed after ${ms}ms:`, error);
    throw error;
  }
}
