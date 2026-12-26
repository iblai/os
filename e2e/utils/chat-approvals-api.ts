/**
 * Direct DM API helpers for the chat Approvals journey (115): an agent's four
 * tool-permission settings, its Virtual Machine switch and the organization's
 * human-in-the-loop flag.
 *
 * Auth follows `virtual-machine-api.ts`: the signed-in admin's `dm_token`,
 * user name and tenant are read off the already-navigated page.
 */

import type { Page } from '@playwright/test';

import { resolveVmApiContext } from './virtual-machine-api';

export interface ToolPermissionSettings {
  tool_permission_mode?: 'auto' | 'manual' | null;
  tool_permission_rules?: Array<{
    tool: string;
    command?: string | null;
    server?: string | null;
  }> | null;
  tool_permission_exempt_tools?: string[] | null;
  allow_user_tool_permission_change?: boolean | null;
  human_in_the_loop_enabled?: boolean | null;
  enable_virtual_machine?: boolean | null;
}

async function settingsEndpoint(page: Page, mentorId: string) {
  const ctx = await resolveVmApiContext(page);
  if (!ctx) {
    throw new Error(
      '[chat-approvals-api] Could not resolve the DM API base or the auth context from the page.',
    );
  }
  return {
    url: `${ctx.dmBase}/api/ai-mentor/orgs/${encodeURIComponent(ctx.tenantKey)}/users/${encodeURIComponent(ctx.username)}/mentors/${encodeURIComponent(mentorId)}/settings/`,
    headers: {
      Authorization: `Token ${ctx.dmToken}`,
      'Content-Type': 'application/json',
    },
  };
}

export async function getMentorToolPermissionSettings(
  page: Page,
  mentorId: string,
): Promise<ToolPermissionSettings> {
  const { url, headers } = await settingsEndpoint(page, mentorId);
  const res = await page.request.get(url, { headers, timeout: 20_000 });
  if (!res.ok()) {
    throw new Error(
      `[chat-approvals-api] GET settings for ${mentorId} → ${res.status()} ${await res.text()}`,
    );
  }
  return (await res.json()) as ToolPermissionSettings;
}

/** Partial PUT, like the settings tabs send; throws when it did not land. */
export async function putMentorToolPermissionSettings(
  page: Page,
  mentorId: string,
  body: Omit<ToolPermissionSettings, 'human_in_the_loop_enabled'>,
): Promise<void> {
  const { url, headers } = await settingsEndpoint(page, mentorId);
  const res = await page.request.put(url, {
    headers,
    data: body,
    timeout: 20_000,
  });
  if (!res.ok()) {
    throw new Error(
      `[chat-approvals-api] PUT settings for ${mentorId} → ${res.status()} ${await res.text()}`,
    );
  }
}

/**
 * Whether the organization has human-in-the-loop chat on
 * (`ENABLE_CHAT_HUMAN_IN_THE_LOOP`, off by default). Reads the agent's
 * settings, which carry the flag; anything unreadable counts as off.
 */
export async function isHumanInTheLoopEnabled(
  page: Page,
  mentorId: string,
): Promise<boolean> {
  try {
    const settings = await getMentorToolPermissionSettings(page, mentorId);
    return settings.human_in_the_loop_enabled === true;
  } catch {
    return false;
  }
}
