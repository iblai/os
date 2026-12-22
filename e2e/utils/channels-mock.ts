/**
 * A stateful, hermetic stand-in for the agent channels API, for the checkpoints
 * that need a dataset the real staging backend cannot give them (a Verified
 * bot, a bot in use, link requests, linked accounts, a forced error).
 *
 * `mockChannelsApi(page)` routes every request to
 *   {dm}/v1/channels...                      catalog, bots, linked accounts
 *   {dm}/v1/agents/{agentId}/channels...     an agent's channels, allow list, link requests
 *   {dm}/v1/agents/{agentId}/channels/links  where the user can chat with the agent
 *   {dm}/v1/channels/settings                the organization's switch for every agent's channels
 * to an in-memory model, so the UI sees its own writes. A request to those
 * routes that the mock does not know is answered 501 and recorded in
 * `mock.unhandled`; it never reaches the real backend, and `mock.assertClean()`
 * fails the test on it. Call it before the page first reads these lists. The
 * catalog's logos are answered with one small image.
 *
 * The usernames in this dataset are made up, and the Allowed Users and Link
 * Requests tables look each one up to show a name or email. That lookup
 *   {dm}/api/core/users/profile/summary/?username=...
 * is answered here too: a user seeded with `seedPerson` by their name and
 * email, anyone else 403, which is what the backend answers for a user the
 * viewer may not see and leaves the username on screen. Clicking a seeded
 * user's name opens the shared profile viewer on them; what it reads then
 * (any request that carries their username, in its path or its query) is
 * answered here as well, and one the mock does not know counts as unhandled.
 *
 * Shapes, status codes and error bodies follow the backend contract: lists are
 * the `{ count, next_page, previous_page, results }` envelope; create answers
 * 201 (a duplicate allow entry whose sender was allowed another way answers
 * 200); deletes answer 204; errors are DRF's `{ field: [..] }`,
 * `{ non_field_errors: [..] }` or `{ detail }`; sensitive bot values are masked
 * unless the detail is read with `?unmask=true`.
 *
 * Link codes are always mocked: seed one with `seedLinkCode`.
 */

import type { Page, Route } from '@playwright/test';

import type {
  AgentChannel,
  AgentChannelInactiveReason,
  ChannelAllowEntry,
  ChannelCatalogEntry,
  ChannelCredential,
  ChannelId,
  ChannelPairingRequest,
  DmPolicy,
  Paginated,
  PairingStatus,
} from './channels-api';

const LOGO_BASE =
  'https://s3.us-east-1.amazonaws.com/iblai-org-dm-static/ibl_ai_mentor/agent_channels/logos/';
const LOGO_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><rect width="20" height="20" rx="4" fill="#2563eb"/></svg>';

/**
 * The catalog as staging returns it (DM 6.11.0, 2026-12-07): Teams, WhatsApp,
 * Slack, Twilio SMS and Telegram are available; Email and Google Chat are not.
 * The logo URLs are staging's; `mockChannelsApi` serves them a small image.
 */
export const LIVE_CHANNELS_CATALOG: ChannelCatalogEntry[] = [
  {
    channel: 'msteams',
    name: 'Microsoft Teams',
    logo_url: `${LOGO_BASE}msteams.svg`,
    available: true,
    credential_schema: {
      appId: {
        type: 'string',
        is_sensitive: false,
      },
      appPassword: {
        type: 'string',
        is_sensitive: true,
      },
      tenantId: {
        type: 'string',
        is_sensitive: false,
        pattern:
          '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$',
        pattern_hint: 'the directory (tenant) ID, a GUID, not a domain name',
      },
    },
    address_label: null,
    auto_link_email: true,
    verifiable: true,
    setup_steps: [
      'Register a bot in Azure Bot Service (or the Teams Developer Portal).',
      "Create a client secret for the bot's Microsoft Entra app.",
      'Enter the app id, the client secret as the app password, and the Entra tenant id.',
      "Set the bot's messaging endpoint to this credential's webhook URL.",
    ],
  },
  {
    channel: 'email',
    name: 'Email',
    logo_url: `${LOGO_BASE}email.svg`,
    available: false,
    credential_schema: {
      inboundPresharedKey: {
        type: 'string',
        is_sensitive: true,
        system_managed: true,
      },
    },
    address_label: 'Inbound email address',
    auto_link_email: true,
    verifiable: false,
    setup_steps: [
      'Create the credential; the inbound key is generated for you.',
      "Configure the email forwarder with this credential's webhook URL and inbound key.",
    ],
  },
  {
    channel: 'whatsapp',
    name: 'WhatsApp',
    logo_url: `${LOGO_BASE}whatsapp.svg`,
    available: true,
    credential_schema: {
      businessAccountId: {
        type: 'string',
        is_sensitive: false,
        pattern: '^[0-9]{1,32}$',
        pattern_hint: 'the WhatsApp Business Account ID (digits only)',
      },
      accessToken: {
        type: 'string',
        is_sensitive: true,
      },
      appSecret: {
        type: 'string',
        is_sensitive: true,
        pattern: '^[0-9a-f]{32}$',
        pattern_hint:
          "the app secret from the Meta app's Basic settings (32 hex characters)",
      },
      verifyToken: {
        type: 'string',
        is_sensitive: true,
        system_managed: true,
      },
      reengagementTemplate: {
        type: 'string',
        is_sensitive: false,
        optional: true,
      },
      templateLanguage: {
        type: 'string',
        is_sensitive: false,
        optional: true,
      },
    },
    address_label: 'Phone number ID',
    auto_link_email: false,
    verifiable: true,
    setup_steps: [
      'Create a Meta app with the WhatsApp product and a system user access token.',
      'Enter the WhatsApp Business Account id, the access token and the app secret.',
      "Set the app's webhook to this credential's webhook URL and its verify token, and subscribe it to the messages field.",
      'Saving the credential subscribes the app to the business account.',
      "Give each agent one of the account's phone number ids.",
      'Optional: an approved template with no parameters, sent instead of a reply after 24 hours without a message from the user.',
    ],
  },
  {
    channel: 'slack',
    name: 'Slack',
    logo_url: `${LOGO_BASE}slack.png`,
    available: true,
    credential_schema: {
      botToken: {
        type: 'string',
        is_sensitive: true,
      },
      signingSecret: {
        type: 'string',
        is_sensitive: true,
      },
    },
    address_label: null,
    auto_link_email: false,
    verifiable: true,
    setup_steps: [
      'Create a Slack app with a bot user, install it to the workspace.',
      "Enter the bot token (xoxb-…) and the app's signing secret.",
      "Set the app's event request URL to this credential's webhook URL.",
    ],
  },
  {
    channel: 'googlechat',
    name: 'Google Chat',
    logo_url: `${LOGO_BASE}googlechat.png`,
    available: false,
    credential_schema: {
      projectNumber: {
        type: 'string',
        is_sensitive: false,
      },
      serviceAccountJson: {
        type: 'string',
        is_sensitive: true,
      },
    },
    address_label: null,
    auto_link_email: true,
    verifiable: true,
    setup_steps: [
      'Enable the Google Chat API and create a service account in the Cloud project.',
      "Enter the project number and the service account's JSON key.",
      "Set the Chat app's HTTP endpoint to this credential's webhook URL.",
    ],
  },
  {
    channel: 'twilio',
    name: 'Twilio SMS',
    logo_url: `${LOGO_BASE}twilio.png`,
    available: true,
    credential_schema: {
      accountSid: {
        type: 'string',
        is_sensitive: false,
      },
      authToken: {
        type: 'string',
        is_sensitive: true,
      },
    },
    address_label: 'Phone number (E.164)',
    auto_link_email: false,
    verifiable: true,
    setup_steps: [
      'Enter the Twilio account SID and auth token.',
      "Set each number's incoming message webhook to this credential's webhook URL.",
      "Give each agent one of the account's numbers.",
    ],
  },
  {
    channel: 'telegram',
    name: 'Telegram',
    logo_url: `${LOGO_BASE}telegram.svg`,
    available: true,
    credential_schema: {
      botToken: {
        type: 'string',
        is_sensitive: true,
        pattern: '^[0-9]{1,20}:[A-Za-z0-9_-]{20,128}$',
        pattern_hint: 'the token BotFather gave, e.g. 123456:ABC-DEF...',
      },
      webhookSecret: {
        type: 'string',
        is_sensitive: true,
        system_managed: true,
      },
    },
    address_label: null,
    auto_link_email: false,
    verifiable: true,
    setup_steps: [
      'Create a bot with @BotFather and enter its token.',
      'The webhook is registered with Telegram once the agent channel is enabled.',
    ],
  },
];

/** The logo URL the mocked catalog gives `channel`. */
export function mockedLogoUrl(channel: ChannelId): string {
  const url = LIVE_CHANNELS_CATALOG.find(
    (entry) => entry.channel === channel,
  )?.logo_url;
  if (!url) throw new Error(`channels-mock: no logo for "${channel}"`);
  return url;
}

export interface MockLinkedAccount {
  identity_id: number;
  channel: ChannelId;
  external_id: string;
  linked_via: 'pairing' | 'auto_email';
  created_at: string;
  last_seen_at: string | null;
}

/** A user behind a username, as the name lookup answers: only what the tables show. */
export interface MockPerson {
  username: string;
  name: string;
  email: string;
}

export interface RecordedRequest {
  method: string;
  path: string;
  query: Record<string, string>;
  body: unknown;
  headers: Record<string, string>;
}

export interface ForcedAnswer {
  status: number;
  body?: unknown;
}

/**
 * What the provider said about a bot when it was last verified (DM 6.11.0
 * `bot_profiles`): Telegram's username, Slack's team, bot user and app (no app
 * when the token lacks users:read), the Teams app id, WhatsApp's numbers by
 * phone number id. A channel's chat link is made from it.
 */
export type MockBotProfile =
  | { username: string }
  | { team_id: string; user_id: string; app_id?: string | null }
  | { app_id: string }
  | { numbers: Record<string, string> };

/** One row of GET /v1/agents/{agentId}/channels/links. */
export interface MockChannelLink {
  channel: ChannelId;
  name: string;
  logo_url: string;
  chat_url: string | null;
  linked: boolean;
}

interface MockAgentChannel extends AgentChannel {
  agentId: string;
}
interface MockAllowEntry extends ChannelAllowEntry {
  agentId: string;
  channel: ChannelId;
}
interface MockPairing extends ChannelPairingRequest {
  agentId: string;
  channel: ChannelId;
  code: string;
}
interface MockCode {
  code: string;
  channel: ChannelId;
  external_id: string;
  agent_id: string;
  agent_name: string;
  pairingId: number | null;
  redeemed: boolean;
}

export interface ChannelsMockOptions {
  /** Replaces the live catalog. */
  catalog?: ChannelCatalogEntry[];
  /** Whether the agents have "Allow Chat Without Signing In" on (rule for `open`). */
  allowAnonymous?: boolean;
  /** The signed-in user, as `created_by` / `added_by` of what the UI creates. */
  username?: string;
  /**
   * The organization's switch for every agent's channels (GET /channels/settings): on or off for
   * an admin, or 403 for a person who may not read it. Default: on.
   */
  organizationChannels?: boolean | 403;
  /** Decides what a created or re-checked bot's provider check answers. Default: verified. */
  verify?: (
    channel: ChannelId,
    value: Record<string, string>,
  ) => { verified: boolean; verification_error?: string };
}

export interface ChannelsMock {
  /** Every request that reached the mock, in order. */
  readonly requests: RecordedRequest[];
  /** Requests to the channels routes that no handler knew (answered 501). */
  readonly unhandled: string[];
  readonly catalog: ChannelCatalogEntry[];
  readonly bots: ChannelCredential[];
  readonly agentChannels: AgentChannel[];
  readonly allowEntries: ChannelAllowEntry[];
  readonly linkRequests: ChannelPairingRequest[];
  readonly linkedAccounts: MockLinkedAccount[];
  /** The username of every name lookup that reached the mock, in order: one per request. */
  readonly personLookups: string[];

  /** The requests that match a method and a path (string: ends with it; RegExp: tests the path after `/v1`). */
  requestsTo(method: string, path: string | RegExp): RecordedRequest[];
  /**
   * Switches the agents' "Allow Chat Without Signing In" rule the mock applies to `open`, as the
   * app's own agent-settings save would on the real backend. Rows already seeded keep their
   * `effective_dm_policy`, unless `refreshSaved` is set: then every saved row reads the new rule
   * at once, as the backend works it out on each read.
   */
  setAllowAnonymous(allowed: boolean, refreshSaved?: boolean): void;
  /** Adds entries to the catalog, so a test can prove the UI is catalog-driven. */
  addCatalogEntries(...entries: ChannelCatalogEntry[]): void;
  seedBot(
    partial: Pick<ChannelCredential, 'channel' | 'label'> &
      Partial<ChannelCredential>,
  ): ChannelCredential;
  seedAgentChannel(
    agentId: string,
    partial: Pick<AgentChannel, 'channel' | 'credential_id'> &
      Partial<AgentChannel>,
  ): AgentChannel;
  seedAllowEntry(
    agentId: string,
    channel: ChannelId,
    partial?: Partial<ChannelAllowEntry>,
  ): ChannelAllowEntry;
  seedLinkRequest(
    agentId: string,
    channel: ChannelId,
    partial?: Partial<ChannelPairingRequest>,
  ): ChannelPairingRequest;
  seedLinkedAccount(partial?: Partial<MockLinkedAccount>): MockLinkedAccount;
  /**
   * A user the name lookup knows, so a row that carries their username shows
   * their name (or their email, when the name only repeats the username).
   */
  seedPerson(person: MockPerson): MockPerson;
  /** A code the preview and redeem calls accept. */
  seedLinkCode(code: {
    code: string;
    channel: ChannelId;
    external_id: string;
    agent_id: string;
    agent_name: string;
  }): void;
  /**
   * Answers the next `times` (default 1) requests matching method and path with
   * `answer` instead of running the handler, then recovers. `method` may be '*'.
   * Examples:
   *   mock.forceNext('DELETE', /credentials\/\d+$/, { status: 409, body: { detail: 'The credential is used by an agent channel; disconnect it first.' } });
   *   mock.forceNext('GET', /\/channels\/credentials$/, { status: 500 });
   *   mock.forceNext('GET', /credentials\/\d+$/, { status: 403, body: { detail: 'You are not allowed to access this resource.' } });
   */
  forceNext(
    method: string,
    path: string | RegExp,
    answer: ForcedAnswer,
    times?: number,
  ): void;
  /**
   * Replaces a bot's profile, which its chat links are made from. A verified
   * bot has one of its own by default; `null` is a bot not saved since DM
   * 6.11.0, whose links carry `chat_url: null`. Saving the bot's values again
   * gives it back its own, as a new verification does.
   */
  setBotProfile(credentialId: number, profile: MockBotProfile | null): void;
  /**
   * Answers every GET .../channels/links with the backend's 403 (may not chat
   * with the agent) or 404 (no such agent) until called with `null`.
   */
  refuseLinks(status: 403 | 404 | null): void;
  /**
   * Sets the organization's switch as an admin elsewhere would, or 403 to refuse its reads and
   * writes. While it is off every agent channel reads `tenant_off` and no chat link is listed.
   */
  setOrganizationChannels(state: boolean | 403): void;
  /** The organization's switch as the mock holds it (403 while refused). */
  organizationChannels(): boolean | 403;
  /**
   * The agent's `disable_channels`, which the real agent settings hold: the mock only reads it
   * for `active` and `inactive_reason` (`agent_off`) and the chat links.
   */
  setAgentChannelsOff(agentId: string, off: boolean): void;
  /** The platform's own switch (`instance_off`), which no screen changes. */
  setPlatformChannelsOff(off: boolean): void;
  /** Throws if a request reached a route the mock does not know. */
  assertClean(): void;
}

const INVALID_CODE = 'This code is invalid or has expired.';
const CODE_ATTEMPTS_PER_HOUR = 10;

function maskValue(value: string): string {
  if (value.length <= 7)
    return `${value.slice(0, 1)}${'*'.repeat(value.length - 1)}`;
  return `${value.slice(0, 3)}${'*'.repeat(value.length - 5)}${value.slice(-2)}`;
}

function pagination<T>(rows: T[], params: URLSearchParams) {
  const pageSize = Math.max(1, Number(params.get('page_size') ?? 50));
  const requested = Number(params.get('page') ?? 1);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  if (!Number.isInteger(requested) || requested < 1 || requested > pages) {
    return null;
  }
  const body: Paginated<T> = {
    count: rows.length,
    next_page: requested < pages ? requested + 1 : null,
    previous_page: requested > 1 ? requested - 1 : null,
    results: rows.slice((requested - 1) * pageSize, requested * pageSize),
  };
  return body;
}

function guid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

type Normalized = { stored: string } | { error: string };

/** A phone number as the backend stores it: a "+" is put before bare digits. */
function e164(raw: string): Normalized {
  let digits = raw.replace(/[\s().-]/g, '');
  if (digits && !digits.startsWith('+')) digits = `+${digits}`;
  return /^\+[1-9][0-9]{6,14}$/.test(digits)
    ? { stored: digits }
    : { error: 'Enter a phone number in E.164 format, e.g. +14155550123.' };
}

/** The sender-id rules of the allow list, per channel (DM 6.11.0 `normalize_external_id`). */
function allowEntryFormat(channel: ChannelId, raw: string): Normalized {
  const value = raw.trim();
  if (!value) return { error: "Enter the sender's id." };
  if (channel === 'msteams') {
    const parts = value.split(':');
    if (parts.length === 2 && parts.every(guid)) {
      return { stored: value.toLowerCase() };
    }
    return {
      error: "Enter the Teams sender as '<Entra tenant id>:<user object id>'.",
    };
  }
  if (channel === 'slack') {
    const upper = value.toUpperCase();
    return /^[TE][A-Z0-9]{2,}:[UW][A-Z0-9]{2,}$/.test(upper)
      ? { stored: upper }
      : { error: "Enter the Slack sender as '<team id>:<user id>'." };
  }
  if (channel === 'telegram') {
    return /^[1-9][0-9]{0,19}$/.test(value)
      ? { stored: value }
      : { error: 'Enter the Telegram user id (digits only).' };
  }
  if (channel === 'whatsapp' && /^[A-Z]{2}\.[A-Za-z0-9]{1,128}$/.test(value)) {
    return { stored: value };
  }
  if (channel === 'whatsapp' || channel === 'twilio') return e164(value);
  return { stored: value };
}

/** The channels the backend answers messages on (DM 6.11.0 `connected_channels`). */
const CHAT_CHANNELS: ReadonlySet<ChannelId> = new Set([
  'msteams',
  'slack',
  'telegram',
  'twilio',
  'whatsapp',
]);

const isSlackId = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Z0-9]{1,32}$/.test(value);

/** The profile a verified bot gets from its provider, made up from its id. */
function ownBotProfile(
  channel: ChannelId,
  credentialId: number,
  address: string,
): MockBotProfile | null {
  switch (channel) {
    case 'telegram':
      return { username: `e2e_bot_${credentialId}` };
    case 'slack':
      return {
        team_id: 'TE2E0001',
        user_id: `UE2E${credentialId}`,
        app_id: `AE2E${credentialId}`,
      };
    case 'msteams':
      return {
        app_id: `00000000-0000-4000-8000-${String(credentialId).padStart(12, '0')}`,
      };
    case 'whatsapp':
      return { numbers: { [address]: '+1 555-010-0123' } };
    default:
      return null;
  }
}

/** The link that opens a chat with the bot, or null (DM 6.11.0 `links.chat_url`). */
function chatUrlFor(
  channel: ChannelId,
  profile: MockBotProfile | null,
  address: string,
): string | null {
  if (channel === 'twilio') {
    return /^\+[1-9]\d{1,14}$/.test(address) ? `sms:${address}` : null;
  }
  if (!profile) return null;
  const fields = profile as Record<string, unknown>;
  switch (channel) {
    case 'telegram':
      return typeof fields.username === 'string' &&
        /^[A-Za-z0-9_]{5,32}$/.test(fields.username)
        ? `https://t.me/${fields.username}`
        : null;
    case 'slack': {
      const { team_id: team, user_id: user, app_id: app } = fields;
      if (!isSlackId(team) || !isSlackId(user)) return null;
      if (app === undefined || app === null) {
        return `slack://user?${new URLSearchParams({ team, id: user })}`;
      }
      return isSlackId(app)
        ? `https://slack.com/app_redirect?${new URLSearchParams({ app, team })}`
        : null;
    }
    case 'msteams':
      return typeof fields.app_id === 'string' && guid(fields.app_id)
        ? `https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(`28:${fields.app_id}`)}`
        : null;
    case 'whatsapp': {
      const numbers = (fields.numbers ?? {}) as Record<string, string>;
      const digits = (numbers[address] ?? '').replace(/\D/g, '');
      return digits ? `https://wa.me/${digits}` : null;
    }
    default:
      return null;
  }
}

export async function mockChannelsApi(
  page: Page,
  options: ChannelsMockOptions = {},
): Promise<ChannelsMock> {
  const username = options.username ?? 'e2e-admin';
  let allowAnonymous = options.allowAnonymous ?? false;
  const verify =
    options.verify ?? (() => ({ verified: true, verification_error: '' }));

  const catalog: ChannelCatalogEntry[] = structuredClone(
    options.catalog ?? LIVE_CHANNELS_CATALOG,
  );
  const bots: ChannelCredential[] = [];
  const secretValues = new Map<number, Record<string, string>>();
  const agentChannels: MockAgentChannel[] = [];
  const allowEntries: MockAllowEntry[] = [];
  const pairings: MockPairing[] = [];
  const identities: MockLinkedAccount[] = [];
  const codes: MockCode[] = [];
  const people = new Map<string, MockPerson>();
  const personLookups: string[] = [];
  const requests: RecordedRequest[] = [];
  const unhandled: string[] = [];
  const forced: {
    method: string;
    path: string | RegExp;
    answer: ForcedAnswer;
    left: number;
  }[] = [];
  const botProfiles = new Map<number, MockBotProfile | null>();
  let linksRefusal: 403 | 404 | null = null;
  let organizationChannels: boolean | 403 =
    options.organizationChannels ?? true;
  let platformChannelsOff = false;
  const agentsOff = new Set<string>();

  let nextId = 9000;
  let clock = Date.now();
  let codeAttempts = 0;
  const id = () => ++nextId;
  const now = () => new Date((clock += 1000)).toISOString();

  const entryOf = (channel: ChannelId) =>
    catalog.find((entry) => entry.channel === channel);
  const strip = <T extends object>(row: T, ...keys: string[]) => {
    const copy = { ...row } as Record<string, unknown>;
    for (const key of keys) delete copy[key];
    return copy;
  };

  function maskedBot(
    bot: ChannelCredential,
    unmask: boolean,
  ): ChannelCredential {
    const raw = secretValues.get(bot.credential_id) ?? {};
    const schema = entryOf(bot.channel)?.credential_schema ?? {};
    const value: Record<string, string> = {};
    for (const [key, text] of Object.entries(raw)) {
      value[key] =
        !unmask && schema[key]?.is_sensitive ? maskValue(text) : text;
    }
    return { ...bot, value };
  }

  function createBot(
    channel: ChannelId,
    label: string,
    raw: Record<string, string>,
  ): ChannelCredential {
    const schema = entryOf(channel)?.credential_schema ?? {};
    const stored = { ...raw };
    for (const [key, field] of Object.entries(schema)) {
      if (field.system_managed) {
        stored[key] =
          `${key}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
      }
    }
    const verdict = verify(channel, stored);
    const credentialId = id();
    const webhookId = `mockwebhook${credentialId}`.padEnd(32, 'x').slice(0, 32);
    const at = now();
    const bot: ChannelCredential = {
      credential_id: credentialId,
      channel,
      label,
      value: {},
      webhook_id: webhookId,
      webhook_url: `https://dm.example.com/v1/webhooks/channels/${webhookId}`,
      verified: verdict.verified,
      verified_at: verdict.verified ? at : null,
      verification_error: verdict.verified
        ? ''
        : (verdict.verification_error ?? ''),
      created_by: username,
      created_at: at,
      updated_at: at,
    };
    secretValues.set(credentialId, stored);
    bots.push(bot);
    return bot;
  }

  function valueErrors(
    channel: ChannelId,
    label: string,
    value: Record<string, string>,
    mode: 'create' | 'patch',
  ): Record<string, unknown> | null {
    const schema = entryOf(channel)?.credential_schema ?? {};
    const where = `credential '${channel}:${label}'`;
    for (const [key, text] of Object.entries(value)) {
      if (mode === 'create' && text === '') {
        return { value: { [key]: ['This field may not be blank.'] } };
      }
    }
    const masked = Object.entries(value).filter(([, text]) =>
      text.includes('***'),
    );
    if (masked.length > 0) {
      return {
        value: [
          `Cannot save masked values for ${where}. Masked fields detected: [${masked.map(([key]) => `'${key}'`).join(', ')}]. Do not send sensitive fields in PATCH requests unless they were modified.`,
        ],
      };
    }
    const extra = Object.keys(value).filter((key) => !(key in schema));
    if (extra.length > 0) {
      return {
        value: [
          `Invalid fields for ${where}: {${extra.map((key) => `'${key}'`).join(', ')}}. Expected fields: {${Object.keys(
            schema,
          )
            .map((key) => `'${key}'`)
            .join(', ')}}`,
        ],
      };
    }
    if (mode === 'create') {
      const missing = Object.entries(schema)
        .filter(
          ([key, field]) =>
            !field.system_managed && !field.optional && !value[key],
        )
        .map(([key]) => key);
      if (missing.length > 0) {
        return {
          value: [
            `Missing required fields for ${where}: {${missing.map((key) => `'${key}'`).join(', ')}}`,
          ],
        };
      }
    }
    for (const [key, text] of Object.entries(value)) {
      const field = schema[key];
      if (field?.pattern && text && !new RegExp(field.pattern).test(text)) {
        return { value: [`${key} must be ${field.pattern_hint ?? 'valid'}`] };
      }
    }
    return null;
  }

  const labelTaken = (channel: ChannelId, label: string, exceptId?: number) =>
    bots.some(
      (bot) =>
        bot.channel === channel &&
        bot.label === label &&
        bot.credential_id !== exceptId,
    );

  const duplicateLabel = (channel: ChannelId, label: string) => ({
    label: [`A ${channel} credential labelled '${label}' already exists.`],
  });

  /** The widest switch that stops a channel (DM 6.18.0 `switches.inactive_reason`). */
  function inactiveReason(
    row: MockAgentChannel,
  ): AgentChannelInactiveReason | null {
    if (platformChannelsOff) return 'instance_off';
    if (organizationChannels === false) return 'tenant_off';
    if (agentsOff.has(row.agentId.toLowerCase())) return 'agent_off';
    if (!row.enabled) return 'channel_off';
    return null;
  }

  function publicChannel(row: MockAgentChannel): AgentChannel {
    const reason = inactiveReason(row);
    return {
      ...(strip(row, 'agentId') as unknown as AgentChannel),
      active: reason === null,
      inactive_reason: reason,
    };
  }

  const effectivePolicy = (policy: DmPolicy): DmPolicy =>
    policy === 'open' && !allowAnonymous ? 'pairing' : policy;

  /**
   * The agent's channels as the signed-in user sees them (DM 6.11.0
   * `AgentChannelLinkListView._links`): enabled, on a verified bot, on a
   * channel the backend answers, in channel order; an allowlist channel only
   * when one of the user's linked accounts there is on its list.
   */
  function linksOf(agentId: string): MockChannelLink[] {
    if (
      platformChannelsOff ||
      organizationChannels === false ||
      agentsOff.has(agentId)
    ) {
      return [];
    }
    const linkedIds = new Map<ChannelId, Set<string>>();
    for (const identity of identities) {
      const ids = linkedIds.get(identity.channel) ?? new Set<string>();
      ids.add(identity.external_id);
      linkedIds.set(identity.channel, ids);
    }
    const verifiedBot = (row: MockAgentChannel) =>
      bots.some(
        (bot) =>
          bot.credential_id === row.credential_id &&
          bot.verified &&
          bot.verified_at !== null &&
          bot.verification_error === '',
      );
    const allowed = (row: MockAgentChannel) =>
      effectivePolicy(row.dm_policy) !== 'allowlist' ||
      allowEntries.some(
        (entry) =>
          entry.agentId === row.agentId &&
          entry.channel === row.channel &&
          (linkedIds.get(row.channel)?.has(entry.external_id) ?? false),
      );
    return agentChannels
      .filter(
        (row) =>
          row.agentId.toLowerCase() === agentId &&
          row.enabled &&
          CHAT_CHANNELS.has(row.channel) &&
          verifiedBot(row) &&
          allowed(row),
      )
      .sort((a, b) => a.channel.localeCompare(b.channel))
      .map((row) => {
        const profile = botProfiles.has(row.credential_id)
          ? botProfiles.get(row.credential_id)!
          : ownBotProfile(row.channel, row.credential_id, row.address);
        return {
          channel: row.channel,
          name:
            LIVE_CHANNELS_CATALOG.find((entry) => entry.channel === row.channel)
              ?.name ?? row.channel,
          logo_url: mockedLogoUrl(row.channel),
          chat_url: chatUrlFor(row.channel, profile, row.address),
          linked: linkedIds.has(row.channel),
        };
      });
  }

  /** The address as the backend stores it (DM 6.11.0 `normalize_address`). */
  function normalizeAddress(channel: ChannelId, raw: string): Normalized {
    const address = raw.trim();
    if (!entryOf(channel)?.address_label) {
      return address
        ? {
            error:
              "This channel's credential is the bot itself; leave the address blank.",
          }
        : { stored: '' };
    }
    if (!address) return { error: 'This channel needs an address.' };
    if (channel === 'whatsapp' && !/^[0-9]{1,32}$/.test(address)) {
      return { error: 'Enter the WhatsApp phone number id (digits only).' };
    }
    if (channel === 'twilio') return e164(address);
    return { stored: address };
  }

  function validateAgentChannel(
    agentId: string,
    body: Record<string, unknown>,
    existing?: MockAgentChannel,
  ): { status: number; body: unknown } | { address: string } {
    const channel = (existing?.channel ?? body.channel) as ChannelId;
    const bot = bots.find(
      (candidate) =>
        candidate.credential_id ===
        (body.credential_id ?? existing?.credential_id),
    );
    if (!bot)
      return {
        status: 400,
        body: { credential_id: ['Credential not found.'] },
      };
    if (bot.channel !== channel) {
      return {
        status: 400,
        body: { credential_id: [`Credential is not a ${channel} credential.`] },
      };
    }
    const normalized = normalizeAddress(
      channel,
      String(body.address ?? existing?.address ?? ''),
    );
    if ('error' in normalized) {
      return { status: 400, body: { address: [normalized.error] } };
    }
    const address = normalized.stored;
    if (body.dm_policy === 'open' && !allowAnonymous) {
      return {
        status: 400,
        body: {
          dm_policy: [
            "'open' lets anonymous guests chat; allow anonymous users on the agent first, or use 'pairing' or 'allowlist'.",
          ],
        },
      };
    }
    const taken = agentChannels.find(
      (row) =>
        row !== existing &&
        row.credential_id === bot.credential_id &&
        row.address === address &&
        row.agentId !== agentId,
    );
    if (taken) {
      return {
        status: 400,
        body: {
          address: [
            address
              ? 'Another agent already uses this credential and address.'
              : 'Another agent already uses this credential.',
          ],
        },
      };
    }
    return { address };
  }

  function respond(route: Route, status: number, body?: unknown) {
    if (status === 204) return route.fulfill({ status });
    return route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify(body ?? {}),
    });
  }

  function listOf<T>(
    route: Route,
    rows: T[],
    params: URLSearchParams,
    map: (row: T) => unknown = (row) => row,
  ) {
    const body = pagination(rows, params);
    if (!body) return respond(route, 404, { detail: 'Invalid page.' });
    return respond(route, 200, { ...body, results: body.results.map(map) });
  }

  const unknownAgentChannel = { detail: 'Agent channel not found.' };

  async function handle(route: Route): Promise<void> {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.slice(url.pathname.indexOf('/v1/') + 3);
    const method = request.method();
    let body: unknown = null;
    if (request.postData()) {
      try {
        body = request.postDataJSON();
      } catch {
        body = request.postData();
      }
    }
    const record: RecordedRequest = {
      method,
      path,
      query: Object.fromEntries(url.searchParams),
      body,
      headers: request.headers(),
    };
    requests.push(record);

    const hit = forced.find(
      (entry) =>
        entry.left > 0 &&
        (entry.method === '*' || entry.method === method) &&
        (typeof entry.path === 'string'
          ? path.endsWith(entry.path)
          : entry.path.test(path)),
    );
    if (hit) {
      hit.left -= 1;
      return respond(route, hit.answer.status, hit.answer.body);
    }

    const data = (body ?? {}) as Record<string, unknown>;
    const params = url.searchParams;
    let m: RegExpMatchArray | null;

    if (path === '/channels' && method === 'GET') {
      return listOf(route, catalog, params);
    }

    if (path === '/channels/settings') {
      if (organizationChannels === 403) {
        return respond(route, 403, {
          detail: 'You do not have permission to perform this action.',
        });
      }
      if (method === 'GET') {
        return respond(route, 200, { enabled: organizationChannels });
      }
      if (method === 'PATCH') {
        if (typeof data.enabled !== 'boolean') {
          return respond(route, 400, { enabled: ['Must be a valid boolean.'] });
        }
        organizationChannels = data.enabled;
        return respond(route, 200, { enabled: organizationChannels });
      }
    }

    if (path === '/channels/credentials') {
      if (method === 'GET') {
        const wanted = params.get('channel');
        const rows = bots
          .filter((bot) => !wanted || bot.channel === wanted)
          .sort((a, b) => b.credential_id - a.credential_id);
        return listOf(route, rows, params, (bot) => maskedBot(bot, false));
      }
      if (method === 'POST') {
        const channel = data.channel as ChannelId;
        if (!entryOf(channel)) {
          return respond(route, 400, {
            channel: [`"${String(data.channel)}" is not a valid choice.`],
          });
        }
        const label = typeof data.label === 'string' ? data.label.trim() : '';
        if (!label) {
          return respond(route, 400, { label: ['This field is required.'] });
        }
        const value = (data.value ?? {}) as Record<string, string>;
        const invalid = valueErrors(channel, label, value, 'create');
        if (invalid) return respond(route, 400, invalid);
        if (labelTaken(channel, label)) {
          return respond(route, 400, duplicateLabel(channel, label));
        }
        return respond(
          route,
          201,
          maskedBot(createBot(channel, label, value), false),
        );
      }
    }

    if ((m = path.match(/^\/channels\/credentials\/(\d+)$/))) {
      const credentialId = Number(m[1]);
      const bot = bots.find((row) => row.credential_id === credentialId);
      if (!bot) {
        return respond(route, 404, { detail: 'Channel credential not found.' });
      }
      if (method === 'GET') {
        return respond(
          route,
          200,
          maskedBot(bot, params.get('unmask') === 'true'),
        );
      }
      if (method === 'PATCH') {
        if ('channel' in data) {
          return respond(route, 400, {
            channel: ["A credential's channel cannot be changed."],
          });
        }
        const label =
          typeof data.label === 'string' ? data.label.trim() : bot.label;
        if (!label) {
          return respond(route, 400, {
            label: ['This field may not be blank.'],
          });
        }
        const value = data.value as Record<string, string> | undefined;
        if (value) {
          const invalid = valueErrors(bot.channel, label, value, 'patch');
          if (invalid) return respond(route, 400, invalid);
          const schema = entryOf(bot.channel)?.credential_schema ?? {};
          for (const [key, text] of Object.entries(value)) {
            if (text === '' && !schema[key]?.optional) {
              return respond(route, 400, {
                value: [`Can't be blank: ${key}.`],
              });
            }
          }
        }
        if (labelTaken(bot.channel, label, bot.credential_id)) {
          return respond(route, 400, duplicateLabel(bot.channel, label));
        }
        bot.label = label;
        if (value) {
          const stored = secretValues.get(credentialId) ?? {};
          for (const [key, text] of Object.entries(value)) {
            if (text === '') delete stored[key];
            else stored[key] = text;
          }
          secretValues.set(credentialId, stored);
          const verdict = verify(bot.channel, stored);
          if (verdict.verified) botProfiles.delete(credentialId);
          bot.verified = verdict.verified;
          bot.verified_at = verdict.verified ? now() : null;
          bot.verification_error = verdict.verified
            ? ''
            : (verdict.verification_error ?? '');
        }
        bot.updated_at = now();
        return respond(route, 200, maskedBot(bot, false));
      }
      if (method === 'DELETE') {
        if (agentChannels.some((row) => row.credential_id === credentialId)) {
          return respond(route, 409, {
            detail:
              'The credential is used by an agent channel; disconnect it first.',
          });
        }
        bots.splice(bots.indexOf(bot), 1);
        secretValues.delete(credentialId);
        return respond(route, 204);
      }
    }

    if (path === '/channels/identities' && method === 'GET') {
      const wanted = params.get('channel');
      const rows = identities
        .filter((row) => !wanted || row.channel === wanted)
        .sort((a, b) => b.identity_id - a.identity_id);
      return listOf(route, rows, params);
    }

    if (
      (path === '/channels/identities/preview' ||
        path === '/channels/identities') &&
      method === 'POST'
    ) {
      const raw = typeof data.code === 'string' ? data.code : undefined;
      if (raw === undefined) {
        return respond(route, 400, { code: ['This field is required.'] });
      }
      if (!raw.trim()) {
        return respond(route, 400, { code: ['This field may not be blank.'] });
      }
      codeAttempts += 1;
      if (codeAttempts > CODE_ATTEMPTS_PER_HOUR) {
        return respond(route, 429, {
          detail: 'Too many attempts; try again in an hour.',
        });
      }
      const code = codes.find(
        (entry) => entry.code === raw.trim().toUpperCase() && !entry.redeemed,
      );
      const pairing = code?.pairingId
        ? pairings.find((row) => row.pairing_id === code.pairingId)
        : undefined;
      if (!code || (pairing && pairing.status !== 'pending')) {
        return respond(route, 400, { code: [INVALID_CODE] });
      }
      if (path.endsWith('/preview')) {
        return respond(route, 200, {
          channel: code.channel,
          external_id: code.external_id,
          agent_id: code.agent_id,
          agent_name: code.agent_name,
        });
      }
      code.redeemed = true;
      if (pairing) {
        pairing.status = 'redeemed';
        pairing.resolved_at = now();
      }
      const identity: MockLinkedAccount = {
        identity_id: id(),
        channel: code.channel,
        external_id: code.external_id,
        linked_via: 'pairing',
        created_at: now(),
        last_seen_at: null,
      };
      identities.push(identity);
      allowEntries.push({
        entry_id: id(),
        agentId: code.agent_id,
        channel: code.channel,
        external_id: code.external_id,
        source: 'pairing',
        added_by: null,
        created_at: now(),
      });
      return respond(route, 201, identity);
    }

    if (
      (m = path.match(/^\/channels\/identities\/(\d+)$/)) &&
      method === 'DELETE'
    ) {
      const identity = identities.find(
        (row) => row.identity_id === Number(m![1]),
      );
      if (!identity) {
        return respond(route, 404, { detail: 'Linked account not found.' });
      }
      identities.splice(identities.indexOf(identity), 1);
      for (let i = allowEntries.length - 1; i >= 0; i -= 1) {
        const entry = allowEntries[i];
        if (
          entry.channel === identity.channel &&
          entry.external_id === identity.external_id &&
          entry.source !== 'admin'
        ) {
          allowEntries.splice(i, 1);
        }
      }
      return respond(route, 204);
    }

    // Before the agent channel routes, as on the backend: "links" would
    // otherwise be read as a channel.
    if ((m = path.match(/^\/agents\/([^/]+)\/channels\/links$/))) {
      if (method !== 'GET') {
        return respond(route, 405, {
          detail: `Method "${method}" not allowed.`,
        });
      }
      // The route's uuid converter matches lower case only.
      if (
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(
          m[1],
        )
      ) {
        return respond(route, 404, { detail: 'Not found.' });
      }
      if (linksRefusal === 403) {
        return respond(route, 403, {
          detail: 'You are not allowed to access this resource.',
        });
      }
      if (linksRefusal === 404) {
        return respond(route, 404, { detail: 'Agent not found.' });
      }
      return listOf(route, linksOf(m[1]), params);
    }

    if (
      (m = path.match(
        /^\/agents\/([^/]+)\/channels(?:\/([a-z]+))?(?:\/(.*))?$/,
      ))
    ) {
      const agentId = m[1];
      const channel = m[2] as ChannelId | undefined;
      const rest = m[3];
      const connection = channel
        ? agentChannels.find(
            (row) => row.agentId === agentId && row.channel === channel,
          )
        : undefined;

      if (!channel) {
        if (method === 'GET') {
          const rows = agentChannels
            .filter((row) => row.agentId === agentId)
            .sort((a, b) => a.channel.localeCompare(b.channel));
          return listOf(route, rows, params, publicChannel);
        }
        if (method === 'POST') {
          const target = data.channel as ChannelId;
          if (!entryOf(target)) {
            return respond(route, 400, {
              channel: [`"${String(data.channel)}" is not a valid choice.`],
            });
          }
          const checked = validateAgentChannel(agentId, data);
          if ('status' in checked) {
            return respond(route, checked.status, checked.body);
          }
          if (
            agentChannels.some(
              (row) => row.agentId === agentId && row.channel === target,
            )
          ) {
            return respond(route, 400, {
              channel: [`The agent is already on ${target}.`],
            });
          }
          const bot = bots.find(
            (row) => row.credential_id === data.credential_id,
          )!;
          const at = now();
          const policy = (data.dm_policy as DmPolicy | undefined) ?? 'pairing';
          const created: MockAgentChannel = {
            agentId,
            channel: target,
            credential_id: bot.credential_id,
            credential_label: bot.label,
            address: checked.address,
            enabled: data.enabled === undefined ? true : Boolean(data.enabled),
            dm_policy: policy,
            effective_dm_policy: effectivePolicy(policy),
            transport: 'native',
            sandbox_path: null,
            error: '',
            verified_at: null,
            created_by: username,
            created_at: at,
            updated_at: at,
          };
          agentChannels.push(created);
          return respond(route, 201, publicChannel(created));
        }
      } else if (!rest) {
        if (!connection) return respond(route, 404, unknownAgentChannel);
        if (method === 'GET')
          return respond(route, 200, publicChannel(connection));
        if (method === 'PATCH') {
          const known = [
            'credential_id',
            'address',
            'enabled',
            'dm_policy',
            'transport',
          ];
          if ('channel' in data) {
            return respond(route, 400, {
              channel: ["An agent channel's channel cannot be changed."],
            });
          }
          if (!Object.keys(data).some((key) => known.includes(key))) {
            return respond(route, 400, {
              non_field_errors: ['Send at least one field to change.'],
            });
          }
          const checked = validateAgentChannel(agentId, data, connection);
          if ('status' in checked) {
            return respond(route, checked.status, checked.body);
          }
          if (data.credential_id !== undefined) {
            const bot = bots.find(
              (row) => row.credential_id === data.credential_id,
            )!;
            connection.credential_id = bot.credential_id;
            connection.credential_label = bot.label;
          }
          if (data.address !== undefined) connection.address = checked.address;
          if (data.enabled !== undefined)
            connection.enabled = Boolean(data.enabled);
          if (data.dm_policy !== undefined) {
            connection.dm_policy = data.dm_policy as DmPolicy;
          }
          connection.effective_dm_policy = effectivePolicy(
            connection.dm_policy,
          );
          connection.updated_at = now();
          return respond(route, 200, publicChannel(connection));
        }
        if (method === 'DELETE') {
          agentChannels.splice(agentChannels.indexOf(connection), 1);
          for (const list of [allowEntries, pairings] as {
            agentId: string;
            channel: ChannelId;
          }[][]) {
            for (let i = list.length - 1; i >= 0; i -= 1) {
              if (list[i].agentId === agentId && list[i].channel === channel) {
                list.splice(i, 1);
              }
            }
          }
          return respond(route, 204);
        }
      } else if (
        rest === 'allow-entries' ||
        rest.startsWith('allow-entries/')
      ) {
        if (!connection) return respond(route, 404, unknownAgentChannel);
        const mine = allowEntries.filter(
          (row) => row.agentId === agentId && row.channel === channel,
        );
        if (rest === 'allow-entries' && method === 'GET') {
          return listOf(
            route,
            [...mine].sort((a, b) => b.entry_id - a.entry_id),
            params,
            (row) => strip(row, 'agentId', 'channel'),
          );
        }
        if (rest === 'allow-entries' && method === 'POST') {
          const parsed = allowEntryFormat(
            channel,
            String(data.external_id ?? ''),
          );
          if ('error' in parsed) {
            return respond(route, 400, { external_id: [parsed.error] });
          }
          const same = mine.find((row) => row.external_id === parsed.stored);
          if (same?.source === 'admin') {
            return respond(route, 400, {
              external_id: ['This sender is already allowed.'],
            });
          }
          if (same) {
            same.source = 'admin';
            same.added_by = username;
            return respond(route, 200, strip(same, 'agentId', 'channel'));
          }
          const entry: MockAllowEntry = {
            entry_id: id(),
            agentId,
            channel,
            external_id: parsed.stored,
            source: 'admin',
            added_by: username,
            created_at: now(),
          };
          allowEntries.push(entry);
          return respond(route, 201, strip(entry, 'agentId', 'channel'));
        }
        if ((m = rest.match(/^allow-entries\/(\d+)$/)) && method === 'DELETE') {
          const entry = mine.find((row) => row.entry_id === Number(m![1]));
          if (!entry)
            return respond(route, 404, { detail: 'Allow entry not found.' });
          allowEntries.splice(allowEntries.indexOf(entry), 1);
          return respond(route, 204);
        }
      } else if (rest === 'pairings' || rest.startsWith('pairings/')) {
        if (!connection) return respond(route, 404, unknownAgentChannel);
        const mine = pairings.filter(
          (row) => row.agentId === agentId && row.channel === channel,
        );
        if (rest === 'pairings' && method === 'GET') {
          const status = (params.get('status') ?? 'pending') as PairingStatus;
          return listOf(
            route,
            mine
              .filter((row) => row.status === status)
              .sort((a, b) => b.pairing_id - a.pairing_id),
            params,
            (row) => strip(row, 'agentId', 'channel', 'code'),
          );
        }
        if ((m = rest.match(/^pairings\/(\d+)$/)) && method === 'DELETE') {
          const pairing = mine.find((row) => row.pairing_id === Number(m![1]));
          if (!pairing) {
            return respond(route, 404, {
              detail: 'Pairing request not found.',
            });
          }
          if (pairing.status !== 'pending') {
            return respond(route, 409, {
              detail: 'The pairing request is no longer pending.',
            });
          }
          pairing.status = 'dismissed';
          pairing.resolved_at = now();
          return respond(route, 204);
        }
      }
    }

    const message = `channels-mock: no handler for ${method} ${path}`;
    unhandled.push(`${method} ${path}`);
    return respond(route, 501, { detail: message });
  }

  await page.route(
    /\/v1\/(channels(\/|\?|$)|agents\/[^/?]+\/channels(\/|\?|$))/,
    handle,
  );
  await page.route(
    (url) => url.href.startsWith(LOGO_BASE),
    (route) =>
      route.fulfill({
        status: 200,
        contentType: 'image/svg+xml',
        body: LOGO_SVG,
      }),
  );

  const isPersonLookup = (url: URL) =>
    url.pathname.endsWith('/api/core/users/profile/summary/') &&
    url.searchParams.has('username');
  const namesSeededPerson = (url: URL) => {
    const parts = url.pathname.split('/');
    const values = [...url.searchParams.values()];
    return [...people.keys()].some(
      (known) =>
        parts.includes(encodeURIComponent(known)) || values.includes(known),
    );
  };

  async function handlePerson(route: Route): Promise<void> {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();

    if (method === 'GET' && isPersonLookup(url)) {
      const asked = url.searchParams.get('username') ?? '';
      personLookups.push(asked);
      const person = people.get(asked);
      if (!person) {
        return respond(route, 403, {
          detail: 'You do not have permission to perform this action.',
        });
      }
      return respond(route, 200, {
        ...person,
        date_joined: '2026-01-15T09:00:00Z',
        profile_image: null,
        bio: null,
        about: null,
        social_links: null,
        public_metadata: {},
      });
    }

    // What the profile viewer reads when it opens on someone else's profile.
    if (method === 'GET' && url.pathname.endsWith('/chat-privacy-config/')) {
      return respond(route, 200, { allow_user_chat_privacy_control: false });
    }
    if (
      method === 'GET' &&
      /\/api\/career\/orgs\/[^/]+\/(institutions|companies)\/users\/[^/]+\/$/.test(
        url.pathname,
      )
    ) {
      return respond(route, 200, []);
    }

    unhandled.push(`${method} ${url.pathname}`);
    return respond(route, 501, {
      detail: `channels-mock: no handler for ${method} ${url.pathname}`,
    });
  }

  await page.route(
    (url) => isPersonLookup(url) || namesSeededPerson(url),
    handlePerson,
  );

  const mock: ChannelsMock = {
    requests,
    unhandled,
    catalog,
    bots,
    agentChannels: agentChannels as AgentChannel[],
    allowEntries: allowEntries as ChannelAllowEntry[],
    linkRequests: pairings as ChannelPairingRequest[],
    linkedAccounts: identities,
    personLookups,

    requestsTo(method, path) {
      return requests.filter(
        (entry) =>
          entry.method === method &&
          (typeof path === 'string'
            ? entry.path.endsWith(path)
            : path.test(entry.path)),
      );
    },
    addCatalogEntries(...entries) {
      catalog.push(...structuredClone(entries));
    },
    seedBot(partial) {
      const bot = createBot(partial.channel, partial.label, {});
      secretValues.set(
        bot.credential_id,
        (partial.value as Record<string, string> | undefined) ?? {},
      );
      Object.assign(bot, strip(partial, 'value'));
      return maskedBot(bot, false);
    },
    seedAgentChannel(agentId, partial) {
      const bot = bots.find(
        (row) => row.credential_id === partial.credential_id,
      );
      const at = now();
      const policy = partial.dm_policy ?? 'pairing';
      const row: MockAgentChannel = {
        agentId,
        credential_label: bot?.label ?? '',
        address: '',
        enabled: true,
        transport: 'native',
        sandbox_path: null,
        error: '',
        verified_at: null,
        created_by: username,
        created_at: at,
        updated_at: at,
        ...partial,
        dm_policy: policy,
        effective_dm_policy:
          partial.effective_dm_policy ?? effectivePolicy(policy),
      };
      agentChannels.push(row);
      return publicChannel(row);
    },
    setAllowAnonymous(allowed, refreshSaved = false) {
      allowAnonymous = allowed;
      if (!refreshSaved) return;
      for (const row of agentChannels) {
        row.effective_dm_policy = effectivePolicy(row.dm_policy);
      }
    },
    seedAllowEntry(agentId, channel, partial = {}) {
      const entry: MockAllowEntry = {
        entry_id: id(),
        agentId,
        channel,
        external_id: '+14155550123',
        source: 'admin',
        added_by: username,
        created_at: now(),
        ...partial,
      };
      allowEntries.push(entry);
      return strip(entry, 'agentId', 'channel') as unknown as ChannelAllowEntry;
    },
    seedLinkRequest(agentId, channel, partial = {}) {
      const at = now();
      const pairing: MockPairing = {
        pairing_id: id(),
        agentId,
        channel,
        code: 'ABCD2345',
        external_id: '+14155550123',
        status: 'pending',
        expires_at: new Date(Date.now() + 3_600_000).toISOString(),
        resolved_at: null,
        created_at: at,
        ...partial,
      };
      pairings.push(pairing);
      return strip(
        pairing,
        'agentId',
        'channel',
        'code',
      ) as unknown as ChannelPairingRequest;
    },
    seedLinkedAccount(partial = {}) {
      const identity: MockLinkedAccount = {
        identity_id: id(),
        channel: 'telegram',
        external_id: '123456789',
        linked_via: 'pairing',
        created_at: now(),
        last_seen_at: null,
        ...partial,
      };
      identities.push(identity);
      return identity;
    },
    seedPerson(person) {
      people.set(person.username, person);
      return person;
    },
    seedLinkCode(code) {
      const pairing = pairings.find(
        (row) =>
          row.agentId === code.agent_id &&
          row.channel === code.channel &&
          row.external_id === code.external_id,
      );
      codes.push({
        ...code,
        code: code.code.toUpperCase(),
        pairingId: pairing?.pairing_id ?? null,
        redeemed: false,
      });
    },
    forceNext(method, path, answer, times = 1) {
      forced.push({ method, path, answer, left: times });
    },
    setBotProfile(credentialId, profile) {
      botProfiles.set(credentialId, profile);
    },
    refuseLinks(status) {
      linksRefusal = status;
    },
    setOrganizationChannels(state) {
      organizationChannels = state;
    },
    organizationChannels() {
      return organizationChannels;
    },
    setAgentChannelsOff(agentId, off) {
      if (off) agentsOff.add(agentId.toLowerCase());
      else agentsOff.delete(agentId.toLowerCase());
    },
    setPlatformChannelsOff(off) {
      platformChannelsOff = off;
    },
    assertClean() {
      if (unhandled.length > 0) {
        throw new Error(
          `channels-mock: ${unhandled.length} request(s) reached no handler: ${unhandled.join(', ')}`,
        );
      }
    },
  };
  return mock;
}

/** What the permission check says about the agent's channels, as the tab asks for it. */
export interface AgentChannelGrants {
  /** `/channel-routing/#action`: attach or change a bot or address, turn a channel on, choose Anyone. */
  routing: boolean;
  /** `/channel-credentials/#list` and `#create`: see and add the organization's bots. */
  bots: boolean;
  /** `/mentors/{id}/channels/#list` and `#create`. */
  channels: boolean;
  /** Every operation on `/mentors/{id}/channels/{channel}/`. */
  perChannel: boolean;
}

/** The organization admin: everything. */
export const ADMIN_CHANNEL_GRANTS: AgentChannelGrants = {
  routing: true,
  bots: true,
  channels: true,
  perChannel: true,
};

/**
 * The agent's owner who is not an admin (perms.json): everything on their own
 * agent's channels, nothing on routing or the organization's bots.
 */
export const OWNER_CHANNEL_GRANTS: AgentChannelGrants = {
  routing: false,
  bots: false,
  channels: true,
  perChannel: true,
};

const CHANNEL_OPERATIONS = [
  'read',
  'write',
  'delete',
  'access_list',
  'access_create',
  'access_delete',
] as const;

function grantsFor(
  resource: string,
  grants: AgentChannelGrants,
): Record<string, boolean> | null {
  if (resource === '/channel-routing/') {
    return grants.routing ? { action: true } : {};
  }
  if (resource === '/channel-credentials/') {
    return grants.bots ? { list: true, create: true } : {};
  }
  const agentChannels = /^\/mentors\/([^/]+)\/channels\/([a-z]+\/)?$/.exec(
    resource,
  );
  if (!agentChannels) return null;
  const [, mentorId, channel] = agentChannels;
  // The backend keys these paths on the agent's numeric `mentor_id` and grants
  // nothing under its UUID, so a tab that asked with the wrong id fails here too.
  if (!/^\d+$/.test(mentorId)) return {};
  if (!channel) return grants.channels ? { list: true, create: true } : {};
  return Object.fromEntries(
    CHANNEL_OPERATIONS.map((operation) => [operation, grants.perChannel]),
  );
}

/**
 * Answers the permission check's channel paths with `grants`, keeping the real
 * answer for every other path the same request asks about, so the staging
 * backend's grants (or their absence) never decide a checkpoint. Register it
 * before Edit Agent opens: the tab asks once when it mounts. It does nothing
 * while the app runs with RBAC off, which the tab reads as "everything allowed".
 */
export async function mockChannelPermissions(
  page: Page,
  grants: AgentChannelGrants = ADMIN_CHANNEL_GRANTS,
): Promise<void> {
  await page.route(
    (url) => url.pathname.includes('/api/core/rbac/permissions/check'),
    async (route) => {
      if (route.request().method() !== 'POST') return route.fallback();
      let answer: Record<string, unknown> = {};
      try {
        const real = await route.fetch();
        answer = real.ok() ? await real.json() : {};
      } catch {
        answer = {};
      }
      const asked: string[] = route.request().postDataJSON()?.resources ?? [];
      for (const resource of asked) {
        const mapped = grantsFor(resource, grants);
        if (mapped) answer[resource] = mapped;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(answer),
      });
    },
  );
}

/**
 * Makes the running app read `NEXT_PUBLIC_ENABLE_RBAC` as true from the first
 * script of every later load of `page` (reload to apply). It chains onto the
 * `window.__ENV__` accessor that `enableAgentChannels` installs, so call it
 * after that and before the reload.
 */
export async function forceRbacOn(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const flag = 'NEXT_PUBLIC_ENABLE_RBAC';
    const previous = Object.getOwnPropertyDescriptor(window, '__ENV__');
    let own: Record<string, unknown> = (previous?.value ?? {}) as Record<
      string,
      unknown
    >;
    Object.defineProperty(window, '__ENV__', {
      configurable: true,
      get: () => ({
        ...(previous?.get ? previous.get.call(window) : own),
        [flag]: 'true',
      }),
      set: (next: Record<string, unknown>) => {
        if (previous?.set) previous.set.call(window, next);
        else own = next;
      },
    });
  });
}
