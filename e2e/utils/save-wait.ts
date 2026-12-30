import { expect, test, type Locator } from '@playwright/test';

export const SAVE_TIMEOUT = 120_000;

/**
 * Runs one wait for an agent save with SAVE_TIMEOUT. Saves sometimes stall on
 * the shared test server, and the default limit for a whole test is no longer
 * than this one wait, so the time spent here is added back to the test's limit.
 */
export async function waitForSave<T>(
  wait: (timeout: number) => Promise<T>,
): Promise<T> {
  const info = test.info();
  // 0 means the test has no limit (e.g. --debug).
  if (info.timeout === 0) return wait(SAVE_TIMEOUT);

  const startedAt = Date.now();
  info.setTimeout(info.timeout + SAVE_TIMEOUT);
  try {
    return await wait(SAVE_TIMEOUT);
  } finally {
    // Relative, so waits that overlap don't undo each other.
    info.setTimeout(info.timeout - SAVE_TIMEOUT + (Date.now() - startedAt));
  }
}

/** Waits for the toast that confirms a save. */
export async function expectSaved(toast: Locator): Promise<void> {
  await waitForSave((timeout) => expect(toast).toBeVisible({ timeout }));
}
