import type { ErrorEvent } from '@sentry/nextjs';

// Sentry's console capture turns every console.error into its own message, and
// lib/logger.tsx wraps each one in per-occurrence parts (tenant, time, agent,
// username, session) while API URLs carry the user. Sentry groups messages by
// their full text, so one bug became hundreds of issues
// (iblai/iblai-platform#3073). Only the grouping changes; the text stays whole.

const LOGGER_PREFIX = /^\[ERROR\](?: \[([^\]]+)\])?$/;
const LOGGER_SUFFIX =
  /\s*(?:\[\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\])?(?: \[mentorId: ([^\]]*)\])?(?: \[username: ([^\]]*)\])?(?: \[sessionId: ([^\]]*)\])?\s*$/;

// Reserved words are real endpoints (`orgs/{org}/users/count`,
// `spend-caps/users/default/`), not people.
const USER_SEGMENT =
  /(\/orgs\/[^/\s"?#]+\/(?:[^\s"?#]*\/)?users\/|\/spend-caps\/status\/|\/api\/user\/v1\/accounts\/|\/api\/profile_images\/v1\/)(?!(?:count|active|courses-completed|default)(?:[/\s"?#]|$))[^/\s"?#]+/g;
// edX keys (`course-v1:Org+Course+Run`, `block-v1:…+type@html+block@id`), also
// URL-encoded.
const EDX_KEY =
  /\b(course|block)-v1(?::|%3A)[\w.~-]+(?:(?:\+|%2B)[\w.~-]+(?:(?:@|%40)[\w.~-]+)?)*/gi;
const PLACEHOLDERS: [RegExp, string][] = [
  [USER_SEGMENT, '$1:user'],
  [/(\/orgs\/)[^/\s"?#]+/g, '$1:org'],
  [EDX_KEY, ':$1'],
  [/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, ':uuid'],
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, ':email'],
  // Short integer ids (`/projects/12/`) only as a whole path segment.
  [/(?<=\/)\d+(?=\/)|\d{4,}/g, ':n'],
];

const LABELLED_JSON = /^(\[[^\]]+\][^{]*?) (\{.*\})$/;

type Json = Record<string, unknown>;

interface LoggerLine {
  body: string;
  tenant?: string;
  mentorId?: string;
  username?: string;
  sessionId?: string;
}

/**
 * The logger's prefix is its own first argument, so `args` (Sentry's
 * `extra.arguments`) tells `[ERROR] [tenant] …` apart from `[ERROR] [label] …`;
 * without it only `[ERROR]` is dropped.
 */
function splitLoggerLine(message: string, args?: unknown): LoggerLine {
  const first: unknown = Array.isArray(args) ? args[0] : undefined;
  const prefix = typeof first === 'string' ? LOGGER_PREFIX.exec(first) : null;
  let tenant: string | undefined;
  let rest: string;
  if (prefix && message.startsWith(first as string)) {
    rest = message.slice((first as string).length);
    tenant = prefix[1];
  } else {
    rest = message.replace(/^\[ERROR\]/, '');
  }
  const suffix = LOGGER_SUFFIX.exec(rest)!;
  return {
    body: rest.slice(0, suffix.index).split('\n')[0].trim(),
    tenant,
    mentorId: suffix[1] || undefined,
    username: suffix[2] || undefined,
    sessionId: suffix[3] || undefined,
  };
}

function normalizeText(text: string): string {
  return PLACEHOLDERS.reduce(
    (out, [pattern, placeholder]) => out.replace(pattern, placeholder),
    text,
  );
}

function normalizeUrl(url: unknown): string {
  return typeof url === 'string'
    ? normalizeText(url.split(/[?#]/)[0])
    : 'unknown';
}

function isJson(value: unknown): value is Json {
  return typeof value === 'object' && value !== null;
}

/**
 * The data layer logs its `ApiError` whole; `request.url` is the endpoint's
 * template (`/orgs/{org}/…`), `url` the address it called.
 */
function endpointOf(json: Json): string | undefined {
  const url = (isJson(json.request) && json.request.url) || json.url;
  return typeof url === 'string' ? normalizeUrl(url) : undefined;
}

/** `text` always opens with `{`, so whatever parses is an object. */
function parseObject(text: string): Json | undefined {
  try {
    return JSON.parse(text) as Json;
  } catch {
    return undefined;
  }
}

const RTK_ERROR_KEYS = new Set(['status', 'data']);

/**
 * RTK Query `console.error`s whatever a base query throws, so a failed SDK
 * request also arrives as a bare `{status, data}` line with no address, next
 * to the base query's own line that has it.
 */
function isBareRtkError(body: string): boolean {
  const json = body.startsWith('{') ? parseObject(body) : undefined;
  if (!json) return false;
  const keys = Object.keys(json);
  return (
    keys.includes('status') && keys.every((key) => RTK_ERROR_KEYS.has(key))
  );
}

function statusOf(json: Json): unknown {
  const error = isJson(json.error) ? json.error : undefined;
  return json.statusCode ?? json.status_code ?? json.status ?? error?.status;
}

export function normalizeConsoleMessage(
  message: string,
  args?: unknown,
): string {
  return normalizeText(splitLoggerLine(message, args).body);
}

/**
 * Same endpoint and status (or same `[label] text:`, chat failure `kind` and
 * status) group together whoever hit it and whatever was sent; the rest of the
 * payload never joins the key.
 */
export function fingerprintFor(message: string, args?: unknown): string[] {
  const { body } = splitLoggerLine(message, args);

  const fetchError = body.startsWith('{') ? parseObject(body) : undefined;
  if (fetchError?.context === 'iblFetchBaseQuery') {
    return [
      'iblFetchBaseQuery',
      normalizeUrl(fetchError.url),
      String(statusOf(fetchError) ?? 'unknown'),
    ];
  }

  const labelled = LABELLED_JSON.exec(body);
  const payload = labelled ? parseObject(labelled[2]) : undefined;
  if (labelled && payload) {
    // `fn=anonymous` is any service call wrapped in an arrow function, so the
    // label alone would merge different endpoints.
    const anonymous = /\bfn=anonymous\b/.test(labelled[1]);
    const endpoint = anonymous ? endpointOf(payload) : undefined;
    if (anonymous && !endpoint) return [normalizeText(body)];
    const kind = isJson(payload.fullMessage)
      ? payload.fullMessage.kind
      : undefined;
    const status = statusOf(payload);
    return [
      normalizeText(labelled[1]),
      ...(endpoint === undefined ? [] : [endpoint]),
      ...(kind === undefined ? [] : [String(kind)]),
      ...(status === undefined ? [] : [String(status)]),
    ];
  }

  return [normalizeText(body)];
}

export function extractLogTags(
  message: string,
  args?: unknown,
): Record<string, string> {
  const { tenant, mentorId, username, sessionId } = splitLoggerLine(
    message,
    args,
  );
  return Object.fromEntries(
    Object.entries({ tenant, mentorId, username, sessionId }).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    ),
  );
}

/**
 * With `attachStacktrace` on, Sentry gives a console message a stack as an
 * exception marked `mechanism.synthetic`; only an unmarked one is a real error.
 */
function hasRealException(event: ErrorEvent): boolean {
  return (
    event.exception?.values?.some((value) => !value.mechanism?.synthetic) ??
    false
  );
}

export function sentryBeforeSend(event: ErrorEvent): ErrorEvent | null {
  if (
    event.logger !== 'console' ||
    typeof event.message !== 'string' ||
    hasRealException(event)
  ) {
    return event;
  }
  const args = event.extra?.arguments;
  if (isBareRtkError(splitLoggerLine(event.message, args).body)) return null;
  return {
    ...event,
    fingerprint: fingerprintFor(event.message, args),
    tags: { ...extractLogTags(event.message, args), ...event.tags },
  };
}
