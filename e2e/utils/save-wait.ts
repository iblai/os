import { expect, type Locator } from '@playwright/test';

/** Agent saves sometimes stall on the shared test server. */
export const SAVE_TIMEOUT = 120_000;

/** Waits for the toast that confirms a save. */
export async function expectSaved(toast: Locator): Promise<void> {
  await expect(toast).toBeVisible({ timeout: SAVE_TIMEOUT });
}
