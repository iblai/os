// Host-side authentication for the side panel (ported from the original panel.js).
//
// <agent-ai authrelyonhost> reads `axd_token` / `axd_token_expires` from THIS
// page's localStorage and forwards them to the mentor iframe (no in-iframe auth
// redirect — browsers block it in extension side panels via storage
// partitioning). The tokens come from chrome.identity.launchWebAuthFlow, and
// the Browse tab reuses the same `dm_token` for the platform's API.

import { BRAND } from './settings';

/**
 * The sign-in host. A client who owns the whole platform names it in their
 * profile's `authUrl`; it is never derived from the platform domain, because a
 * guessed `login.<domain>` that does not exist breaks sign-in with a blank
 * window rather than an error anyone can read.
 *
 * Note for a branded build: `chrome.identity.getRedirectURL()` is
 * `https://<extension-id>.chromiumapp.org/`, and every branded extension has
 * its own id — so this host has to allow-list that redirect URI before the
 * build can sign anybody in.
 */
export const AUTH_URL = BRAND.authUrl;

const SESSION_KEYS = [
  'axd_token',
  'axd_token_expires',
  'dm_token',
  'dm_token_expires',
  'edx_jwt_token',
  'userData',
  'tenant',
  'consented_to_data_collection',
];

/**
 * True when a stored session can still authenticate the panel.
 *
 * Presence is not enough. An expired `axd_token` is still a string in
 * localStorage, and treating it as a session is what stranded the panel: we
 * installed dead tokens into the mentor iframe, it 401'd, posted `authExpired`,
 * and nothing here ever minted a replacement.
 *
 * A session with no recorded expiry counts as valid — those predate the field,
 * and forcing a sign-in on them would be worse than the occasional stale one.
 */
export function isAuthed(): boolean {
  if (!localStorage.getItem('axd_token')) return false;
  return !isSessionExpired();
}

// Extract ibl's session payload (a JSON `data` param — the same shape the web
// app's /mobile-sso-login consumes) and store its keys in localStorage.
export function storeSessionFromRedirect(responseUrl: string): void {
  const url = new URL(responseUrl);
  const data =
    url.searchParams.get('data') ||
    new URLSearchParams(url.hash.replace(/^#/, '')).get('data');
  if (!data) {
    throw new Error(`no "data" param in auth redirect: ${responseUrl}`);
  }
  const session = JSON.parse(data) as Record<string, unknown>;
  // Drop the previous session first. A payload carries only the keys it has,
  // so writing over the old one can leave another session's leftovers behind —
  // and an orphaned `axd_token_expires` would make the session we just minted
  // read as already expired, locking the panel out for good.
  for (const key of SESSION_KEYS) localStorage.removeItem(key);
  Object.entries(session).forEach(([key, value]) =>
    localStorage.setItem(key, String(value)),
  );
}

// Build the auth SPA URL for the interactive first sign-in.
//
// `fresh` is what makes signing out mean anything. Clearing our own storage
// leaves the auth app holding its session, so the next flow returns the SAME
// account without ever showing a form — indistinguishable from the sign-out
// having failed. These are the two params the web app sends for the same
// reason (`providers/index.tsx`).
function loginUrl(redirectUri: string, fresh: boolean): string {
  const params = new URLSearchParams({ 'redirect-to': redirectUri });
  if (fresh) {
    params.set('enforce_logout', '1');
    params.set('logout', '1');
  }
  return `${AUTH_URL}/login?${params.toString()}`;
}

// Build the auth SPA URL for a tenant SWITCH. This mirrors the web tenant switch
// (SDK `handleTenantSwitch`), which hits `/login/complete` — NOT `/login` — with
// the target `tenant` and a `redirect-to`.
// The distinction matters: `/login` is the interactive login page, and with an
// existing auth session it just returns the CURRENT tenant, ignoring `?tenant=`
// (which is why switching used to land back on the same tenant). `/login/complete`
// is the token-exchange endpoint that mints the requested tenant's tokens and
// returns them in the redirect `data`.
//
// We no longer forward our own edX JWT as `token`. The auth app keeps its own
// copy in its own storage and authorises the mint with that, so ours duplicated
// what the other end already had — and it is to stop handing that JWT to apps
// at all, which would leave us nothing to forward.
//
// What makes that safe is that this URL and the one `loginUrl` builds share an
// origin (`AUTH_URL`): the JWT the auth app writes when we sign in is in the
// storage it reads when we come back to switch. localStorage is origin-scoped,
// so that identity is the whole argument.
//
// Where that storage does not carry over between `launchWebAuthFlow` windows,
// the auth app's first call 401s and it sends the user through a sign-in
// carrying this same `redirect-to` — the flow still ends at our redirect URI
// with a session, at the cost of one sign-in rather than a failed switch.
function switchTenantUrl(redirectUri: string, tenant: string): string {
  const params = new URLSearchParams({
    tenant,
    'redirect-to': redirectUri,
  });
  return `${AUTH_URL}/login/complete?${params.toString()}`;
}

// `tenant` switches the session to a different platform (see switchTenantUrl).
// Omitted on first sign-in, where the interactive login picks the user's default.
export async function signIn(
  tenant?: string,
  fresh = false,
  wanted?: () => boolean,
): Promise<void> {
  // Chrome intercepts navigations to this URL and hands the full URL back to us.
  const redirectUri = chrome.identity.getRedirectURL(); // https://<id>.chromiumapp.org/
  const authUrl = tenant
    ? switchTenantUrl(redirectUri, tenant)
    : loginUrl(redirectUri, fresh);
  const responseUrl = await chrome.identity.launchWebAuthFlow({
    url: authUrl,
    interactive: true,
  });
  if (!responseUrl) throw new Error('auth flow returned no redirect URL');
  // A flow the person walked away from still settles — minutes later, with a
  // whole session in hand. The caller's own staleness check cannot stop that,
  // because the write happens HERE: storing it would sign them back into the
  // account they just left, so an abandoned payload is dropped unread.
  if (wanted && !wanted()) return;
  storeSessionFromRedirect(responseUrl);
}

/**
 * True when a session exists afterwards; a failed flow throws.
 *
 * `fresh` asks for a different account rather than whichever one the auth app
 * still has — what the sign-in after a sign-out needs. `wanted` is asked again
 * once the window comes back, and a no drops the session (see `signIn`).
 */
export async function ensureSignedIn(
  fresh = false,
  wanted?: () => boolean,
): Promise<boolean> {
  if (!fresh && isAuthed()) return true;
  await signIn(undefined, fresh, wanted);
  return isAuthed();
}

export function clearSession(): void {
  for (const key of [...SESSION_KEYS, 'current_tenant', 'tenants']) {
    localStorage.removeItem(key);
  }
}

// Reassemble the `data` payload /sso-login-complete expects. Mirrors the web
// login's direct redirect: tokens + userData + current_tenant {key} only. The
// full `tenants` array is DELIBERATELY omitted — it's large enough to overflow
// the request line (HTTP 431), and the app re-fetches it after auth anyway.
export function sessionData(): Record<string, string> {
  const session: Record<string, string> = {};
  for (const key of SESSION_KEYS) {
    const value = localStorage.getItem(key);
    if (value != null) session[key] = value;
  }
  // Only the current platform's key (crop off the rest of the object).
  const currentTenant = localStorage.getItem('current_tenant');
  if (currentTenant) {
    try {
      session.current_tenant = JSON.stringify({
        key: (JSON.parse(currentTenant) as { key: string }).key,
      });
    } catch {
      session.current_tenant = currentTenant;
    }
  }
  return session;
}

export function dmToken(): string | null {
  return localStorage.getItem('dm_token');
}

/** The platform key the session is bound to (`tenant` is the auth SPA's name for it). */
export function org(): string | null {
  return localStorage.getItem('tenant');
}

/** Same field the OS app reads as the username (`userData.user_nicename`). */
export function username(): string | null {
  const raw = localStorage.getItem('userData');
  if (!raw) return null;
  try {
    const nicename = (JSON.parse(raw) as { user_nicename?: unknown })
      .user_nicename;
    return typeof nicename === 'string' && nicename ? nicename : null;
  } catch {
    return null;
  }
}

/**
 * True only when `key` holds a date that has already passed.
 *
 * An absent or unparseable stamp reads as NOT expired: sessions stored before
 * we recorded one are common, and forcing those people to sign in again would
 * be a worse bug than occasionally trusting a stale token.
 */
function stampPassed(key: string, now: number, skewMs = 0): boolean {
  const raw = localStorage.getItem(key);
  if (!raw) return false;
  const expires = Date.parse(raw);
  return Number.isFinite(expires) && expires <= now + skewMs;
}

/** True only when `dm_token_expires` parses as a date that has passed. */
export function tokenExpired(now = Date.now()): boolean {
  return stampPassed('dm_token_expires', now);
}

/**
 * How soon before the stamped expiry a session stops being worth installing.
 *
 * `signIn` takes seconds, so a token with one second left dies during the
 * round-trip and lands the iframe straight back in recovery.
 */
const EXPIRY_SKEW_MS = 30_000;

/**
 * True when the session `<agent-ai>` forwards has expired (or is about to).
 *
 * This is the token the mentor iframe actually authenticates with, so it — not
 * `dm_token_expires` — decides whether the panel still has a usable session.
 */
export function isSessionExpired(now = Date.now()): boolean {
  return stampPassed('axd_token_expires', now, EXPIRY_SKEW_MS);
}

/**
 * Everything a run needs, or null when the session cannot serve one. Lives here
 * rather than in a component because the service worker has no localStorage —
 * the panel reads the session and hands it over the port.
 */
export function credentials(): {
  dmToken: string;
  org: string;
  username: string;
} | null {
  const token = dmToken();
  const platform = org();
  const user = username();
  if (!token || !platform || !user || tokenExpired()) return null;
  return { dmToken: token, org: platform, username: user };
}
