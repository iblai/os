/**
 * Direct DM API helpers for agent channels: organization bots (channel
 * credentials), an agent's channel connections, its allow list and link
 * requests.
 *
 * Journeys 114, 125 and 126 drive the UI for what they cover and use these for
 * fixtures the UI would be slow or circular to produce, and to leave no residue:
 * a bot an agent still uses cannot be deleted (409), so cleanup disconnects the
 * agent's channel first.
 *
 * Routes are the native `/v1` ones at the DM root, with no trailing slash:
 *   GET/POST   {dm}/v1/channels/credentials           GET/PATCH/DELETE .../{id}
 *   GET/POST   {dm}/v1/agents/{agentId}/channels      GET/PATCH/DELETE .../{channel}
 *   GET/POST   {dm}/v1/agents/{agentId}/channels/{channel}/allow-entries
 *   DELETE     .../allow-entries/{entryId}
 *   GET        .../pairings                           DELETE .../pairings/{id}
 *
 * The code endpoints (`POST /v1/channels/identities` and `.../preview`) allow
 * 10 calls per user per hour and are deliberately NOT wrapped: they are always
 * mocked (`channels-mock.ts`).
 *
 * Auth follows `virtual-machine-api.ts`: `dm_token` and `current_tenant` are
 * read off the already-navigated page's localStorage, the DM base from the app's
 * own traffic (`dm-api.ts`). Writes THROW on failure; deletes are best effort
 * and treat 404 as success.
 */

import { randomBytes, randomInt } from 'crypto';
import { test, type APIResponse, type Page } from '@playwright/test';
import { logger } from '@iblai/iblai-js/playwright';

import { tryResolveDmApiBase } from './dm-api';

export type ChannelId =
  | 'msteams'
  | 'email'
  | 'whatsapp'
  | 'slack'
  | 'googlechat'
  | 'twilio'
  | 'telegram';
export type DmPolicy = 'pairing' | 'allowlist' | 'open';
export type PairingStatus = 'pending' | 'redeemed' | 'dismissed' | 'expired';

export interface Paginated<T> {
  count: number;
  next_page: number | null;
  previous_page: number | null;
  results: T[];
}

export interface CredentialSchemaField {
  type: 'string';
  is_sensitive: boolean;
  system_managed?: true;
  optional?: true;
  pattern?: string;
  pattern_hint?: string;
}

export interface ChannelCatalogEntry {
  channel: ChannelId;
  name: string;
  /** An absolute URL on DM 6.11.0 and later; older backends leave it out. */
  logo_url?: string | null;
  available: boolean;
  credential_schema: Record<string, CredentialSchemaField>;
  address_label: string | null;
  auto_link_email: boolean;
  verifiable: boolean;
  setup_steps: string[];
}

export interface ChannelCredential {
  credential_id: number;
  channel: ChannelId;
  label: string;
  value: Record<string, string>;
  webhook_id: string;
  webhook_url: string;
  verified: boolean;
  verified_at: string | null;
  verification_error: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AgentChannel {
  channel: ChannelId;
  credential_id: number;
  credential_label: string;
  address: string;
  enabled: boolean;
  dm_policy: DmPolicy;
  effective_dm_policy: DmPolicy;
  transport: 'native' | 'claw';
  sandbox_path: string | null;
  error: string;
  verified_at: string | null;
  /** DM 6.18.0: whether it answers now, after every switch. */
  active?: boolean;
  /** DM 6.18.0: the widest switch that is off, or null while it answers. */
  inactive_reason?: AgentChannelInactiveReason | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export type AgentChannelInactiveReason =
  | 'instance_off'
  | 'tenant_off'
  | 'agent_off'
  | 'channel_off';

export interface AgentChannelCreate {
  channel: ChannelId;
  credential_id: number;
  address?: string;
  enabled?: boolean;
  dm_policy?: DmPolicy;
}

export interface ChannelAllowEntry {
  entry_id: number;
  external_id: string;
  source: 'pairing' | 'admin' | 'auto_email';
  added_by: string | null;
  created_at: string;
}

export interface ChannelPairingRequest {
  pairing_id: number;
  external_id: string;
  status: PairingStatus;
  expires_at: string;
  resolved_at: string | null;
  created_at: string;
}

export interface ChannelsApiContext {
  dmBase: string;
  dmToken: string;
  tenantKey: string;
}

/** The provider is asked synchronously on save, up to 10 s per call. */
export const BOT_SAVE_TIMEOUT_MS = 45_000;

export async function resolveChannelsApiContext(
  page: Page,
): Promise<ChannelsApiContext | null> {
  const dmBase = await tryResolveDmApiBase(page, {
    allowReload: false,
    timeout: 10_000,
  });
  if (!dmBase) return null;

  const auth = await page.evaluate(() => {
    const dmToken = localStorage.getItem('dm_token');
    let tenantKey: string | null = null;
    try {
      const raw = localStorage.getItem('current_tenant');
      if (raw) {
        const parsed = JSON.parse(raw);
        tenantKey = typeof parsed === 'string' ? parsed : (parsed?.key ?? null);
      }
    } catch {
      tenantKey = null;
    }
    return { dmToken, tenantKey };
  });

  if (!auth.dmToken || !auth.tenantKey) return null;
  return { dmBase, dmToken: auth.dmToken, tenantKey: auth.tenantKey };
}

async function requireContext(page: Page): Promise<ChannelsApiContext> {
  const ctx = await resolveChannelsApiContext(page);
  if (!ctx) {
    throw new Error(
      '[channels-api] Could not resolve the DM API base or the auth context ' +
        '(dm_token / current_tenant) from the page. Set DM_URL to override ' +
        'the base, and make sure the page is signed in and on the platform.',
    );
  }
  return ctx;
}

function headers(ctx: ChannelsApiContext): Record<string, string> {
  return {
    Authorization: `Token ${ctx.dmToken}`,
    'iblai-org': ctx.tenantKey,
    'Content-Type': 'application/json',
  };
}

function query(params: Record<string, string | number | undefined>): string {
  const pairs = Object.entries(params).filter(
    (entry): entry is [string, string | number] => entry[1] !== undefined,
  );
  if (pairs.length === 0) return '';
  return `?${pairs.map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&')}`;
}

const credentialsUrl = (ctx: ChannelsApiContext) =>
  `${ctx.dmBase}/v1/channels/credentials`;
const agentChannelsUrl = (ctx: ChannelsApiContext, agentId: string) =>
  `${ctx.dmBase}/v1/agents/${encodeURIComponent(agentId.toLowerCase())}/channels`;
const agentChannelUrl = (
  ctx: ChannelsApiContext,
  agentId: string,
  channel: ChannelId,
) => `${agentChannelsUrl(ctx, agentId)}/${channel}`;

async function readJson<T>(res: APIResponse, what: string): Promise<T> {
  if (!res.ok()) {
    throw new Error(
      `[channels-api] ${what} -> ${res.status()} ${await res.text()}`,
    );
  }
  return (await res.json()) as T;
}

/**
 * A label unique across runs, workers and retries, always starting with "E2E "
 * so a stray one is recognisable. Credential labels are unique per channel in
 * the organization and capped at 255 characters.
 */
export function channelStamp(kind = 'Bot'): string {
  let worker = 0;
  try {
    worker = test.info().parallelIndex;
  } catch {
    worker = 0;
  }
  const clock = Date.now().toString(36);
  const random = randomBytes(3).toString('hex');
  return `E2E ${kind} ${clock}-w${worker}-${random}`;
}

function digits(length: number): string {
  let out = String(randomInt(1, 10));
  while (out.length < length) out += String(randomInt(0, 10));
  return out;
}

function urlSafe(length: number): string {
  return randomBytes(length)
    .toString('base64url')
    .replace(/[^A-Za-z0-9_-]/g, 'x')
    .slice(0, length);
}

function guid(): string {
  const hex = randomBytes(16).toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const hex32 = () => randomBytes(16).toString('hex');

/**
 * A made-up but well-formed set of values for a channel's non-system-managed
 * fields, accepted by the backend's format checks and refused by the provider,
 * so a bot made from it is saved as Not Verified.
 */
export function madeUpChannelValues(
  channel: ChannelId,
): Record<string, string> {
  switch (channel) {
    case 'telegram':
      return { botToken: `${digits(9)}:${urlSafe(35)}` };
    case 'whatsapp':
      return {
        businessAccountId: digits(15),
        accessToken: `EAAB${urlSafe(60)}`,
        appSecret: hex32(),
      };
    case 'msteams':
      return {
        appId: guid(),
        appPassword: `${urlSafe(8)}~${urlSafe(30)}`,
        tenantId: guid(),
      };
    case 'slack':
      return {
        botToken: `xoxb-${digits(12)}-${digits(13)}-${urlSafe(24)}`,
        signingSecret: hex32(),
      };
    case 'twilio':
      return { accountSid: `AC${hex32()}`, authToken: hex32() };
    default:
      throw new Error(`[channels-api] No made-up values for "${channel}"`);
  }
}

/** The catalog exactly as the backend returns it (all entries, available or not). */
export async function getChannelCatalog(
  page: Page,
): Promise<ChannelCatalogEntry[]> {
  const ctx = await requireContext(page);
  const res = await page.request.get(
    `${ctx.dmBase}/v1/channels${query({ page_size: 50 })}`,
    { headers: headers(ctx), timeout: 20_000 },
  );
  return (await readJson<Paginated<ChannelCatalogEntry>>(res, 'GET catalog'))
    .results;
}

export interface CreateChannelBotInput {
  channel: ChannelId;
  label: string;
  value: Record<string, string>;
}

/**
 * Creates a bot. The backend asks the provider first (up to 10 s per call) and
 * saves the bot either way: made-up values answer 201 with `verified: false`.
 */
export async function createChannelBot(
  page: Page,
  input: CreateChannelBotInput,
): Promise<ChannelCredential> {
  const ctx = await requireContext(page);
  const res = await page.request.post(credentialsUrl(ctx), {
    headers: headers(ctx),
    data: input,
    timeout: BOT_SAVE_TIMEOUT_MS,
  });
  return readJson<ChannelCredential>(res, `POST bot "${input.label}"`);
}

/** The bot as the list shows it (sensitive values masked), or the raw ones with `unmask`. */
export async function getChannelBot(
  page: Page,
  credentialId: number,
  options: { unmask?: boolean } = {},
): Promise<ChannelCredential> {
  const ctx = await requireContext(page);
  const res = await page.request.get(
    `${credentialsUrl(ctx)}/${credentialId}${query({ unmask: options.unmask ? 'true' : undefined })}`,
    { headers: headers(ctx), timeout: 20_000 },
  );
  return readJson<ChannelCredential>(res, `GET bot ${credentialId}`);
}

export async function listChannelBots(
  page: Page,
  params: { channel?: ChannelId; page?: number; page_size?: number } = {},
): Promise<Paginated<ChannelCredential>> {
  const ctx = await requireContext(page);
  const res = await page.request.get(`${credentialsUrl(ctx)}${query(params)}`, {
    headers: headers(ctx),
    timeout: 20_000,
  });
  return readJson<Paginated<ChannelCredential>>(res, 'GET bots');
}

/** Walks the pages for a bot by exact label; the first page is never assumed to hold it. */
export async function findChannelBotByLabel(
  page: Page,
  label: string,
): Promise<ChannelCredential | null> {
  let pageNumber: number | null = 1;
  while (pageNumber !== null) {
    const list = await listChannelBots(page, {
      page: pageNumber,
      page_size: 50,
    });
    const hit = list.results.find((bot) => bot.label === label);
    if (hit) return hit;
    pageNumber = list.next_page;
  }
  return null;
}

/** Best effort. 404 counts as deleted; 409 (an agent still uses it) is logged. */
export async function deleteChannelBot(
  page: Page,
  credentialId: number,
): Promise<boolean> {
  try {
    const ctx = await resolveChannelsApiContext(page);
    if (!ctx) {
      logger.warn('[channels-api] No API context, skipping bot delete');
      return false;
    }
    const res = await page.request.delete(
      `${credentialsUrl(ctx)}/${credentialId}`,
      { headers: headers(ctx), timeout: 20_000 },
    );
    if (res.ok() || res.status() === 404) return true;
    logger.warn(
      `[channels-api] DELETE bot ${credentialId} -> ${res.status()} ${await res.text()}`,
    );
  } catch (err) {
    logger.warn(`[channels-api] Failed to delete bot ${credentialId}: ${err}`);
  }
  return false;
}

export async function listAgentChannels(
  page: Page,
  agentId: string,
): Promise<AgentChannel[]> {
  const ctx = await requireContext(page);
  const res = await page.request.get(
    `${agentChannelsUrl(ctx, agentId)}${query({ page_size: 50 })}`,
    { headers: headers(ctx), timeout: 20_000 },
  );
  return (await readJson<Paginated<AgentChannel>>(res, 'GET agent channels'))
    .results;
}

/** Connects an agent to a bot. Needs a tenant admin token; throws otherwise. */
export async function connectAgentChannel(
  page: Page,
  agentId: string,
  body: AgentChannelCreate,
): Promise<AgentChannel> {
  const ctx = await requireContext(page);
  const res = await page.request.post(agentChannelsUrl(ctx, agentId), {
    headers: headers(ctx),
    data: body,
    timeout: 30_000,
  });
  return readJson<AgentChannel>(res, `POST ${body.channel} on agent`);
}

export async function updateAgentChannel(
  page: Page,
  agentId: string,
  channel: ChannelId,
  body: Partial<Omit<AgentChannelCreate, 'channel'>>,
): Promise<AgentChannel> {
  const ctx = await requireContext(page);
  const res = await page.request.patch(agentChannelUrl(ctx, agentId, channel), {
    headers: headers(ctx),
    data: body,
    timeout: 30_000,
  });
  return readJson<AgentChannel>(res, `PATCH ${channel} on agent`);
}

/** Best effort. 404 counts as disconnected. Removes the channel's allow list and link requests too. */
export async function disconnectAgentChannel(
  page: Page,
  agentId: string,
  channel: ChannelId,
): Promise<boolean> {
  try {
    const ctx = await resolveChannelsApiContext(page);
    if (!ctx) {
      logger.warn('[channels-api] No API context, skipping disconnect');
      return false;
    }
    const res = await page.request.delete(
      agentChannelUrl(ctx, agentId, channel),
      { headers: headers(ctx), timeout: 20_000 },
    );
    if (res.ok() || res.status() === 404) return true;
    logger.warn(
      `[channels-api] DELETE ${channel} on agent -> ${res.status()} ${await res.text()}`,
    );
  } catch (err) {
    logger.warn(`[channels-api] Failed to disconnect ${channel}: ${err}`);
  }
  return false;
}

export async function listAllowEntries(
  page: Page,
  agentId: string,
  channel: ChannelId,
): Promise<ChannelAllowEntry[]> {
  const ctx = await requireContext(page);
  const res = await page.request.get(
    `${agentChannelUrl(ctx, agentId, channel)}/allow-entries${query({ page_size: 50 })}`,
    { headers: headers(ctx), timeout: 20_000 },
  );
  return (
    await readJson<Paginated<ChannelAllowEntry>>(res, 'GET allow entries')
  ).results;
}

export async function addAllowEntry(
  page: Page,
  agentId: string,
  channel: ChannelId,
  externalId: string,
): Promise<ChannelAllowEntry> {
  const ctx = await requireContext(page);
  const res = await page.request.post(
    `${agentChannelUrl(ctx, agentId, channel)}/allow-entries`,
    {
      headers: headers(ctx),
      data: { external_id: externalId },
      timeout: 20_000,
    },
  );
  return readJson<ChannelAllowEntry>(res, `POST allow entry ${externalId}`);
}

/** Best effort. 404 counts as removed. */
export async function removeAllowEntry(
  page: Page,
  agentId: string,
  channel: ChannelId,
  entryId: number,
): Promise<boolean> {
  try {
    const ctx = await resolveChannelsApiContext(page);
    if (!ctx) return false;
    const res = await page.request.delete(
      `${agentChannelUrl(ctx, agentId, channel)}/allow-entries/${entryId}`,
      { headers: headers(ctx), timeout: 20_000 },
    );
    if (res.ok() || res.status() === 404) return true;
    logger.warn(
      `[channels-api] DELETE allow entry ${entryId} -> ${res.status()} ${await res.text()}`,
    );
  } catch (err) {
    logger.warn(
      `[channels-api] Failed to remove allow entry ${entryId}: ${err}`,
    );
  }
  return false;
}

export async function listLinkRequests(
  page: Page,
  agentId: string,
  channel: ChannelId,
  status: PairingStatus = 'pending',
): Promise<ChannelPairingRequest[]> {
  const ctx = await requireContext(page);
  const res = await page.request.get(
    `${agentChannelUrl(ctx, agentId, channel)}/pairings${query({ status, page_size: 50 })}`,
    { headers: headers(ctx), timeout: 20_000 },
  );
  return (
    await readJson<Paginated<ChannelPairingRequest>>(res, 'GET link requests')
  ).results;
}

/**
 * Removes a bot the test created: first disconnects every channel an agent
 * holds on it (the backend answers 409 to a delete while one exists), then
 * deletes the bot. Best effort; safe to call with a bot already gone.
 */
export async function cleanupChannelBot(
  page: Page,
  credentialId: number,
  connections: ReadonlyArray<{ agentId: string; channel: ChannelId }> = [],
): Promise<void> {
  for (const { agentId, channel } of connections) {
    await disconnectAgentChannel(page, agentId, channel);
  }
  await deleteChannelBot(page, credentialId);
}
