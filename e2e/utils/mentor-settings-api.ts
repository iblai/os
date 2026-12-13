import type { Page } from '@playwright/test';

import { resolveVmApiContext } from './virtual-machine-api';

/**
 * Partial PUT of an agent's settings (the same endpoint the Settings tab
 * saves to), used to seed state the UI can no longer produce — e.g. a saved
 * file type the agent's model cannot read. Throws if it does not land.
 */
export async function putMentorSettings(
  page: Page,
  mentorId: string,
  body: Record<string, unknown>,
): Promise<void> {
  const ctx = await resolveVmApiContext(page);
  if (!ctx) {
    throw new Error(
      '[mentor-settings-api] Could not resolve the DM API base or auth context from the page',
    );
  }
  const url = `${ctx.dmBase}/api/ai-mentor/orgs/${encodeURIComponent(ctx.tenantKey)}/users/${encodeURIComponent(ctx.username)}/mentors/${encodeURIComponent(mentorId)}/settings/`;
  const res = await page.request.put(url, {
    headers: {
      Authorization: `Token ${ctx.dmToken}`,
      'Content-Type': 'application/json',
    },
    data: body,
    timeout: 20_000,
  });
  if (!res.ok()) {
    throw new Error(
      `[mentor-settings-api] PUT settings for ${mentorId} -> ${res.status()} ${await res.text()}`,
    );
  }
}
