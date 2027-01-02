import {
  beginAuthRecoveryRoundTrip,
  isSignInRequired,
  requireSignIn,
} from '@/lib/auth-recovery-lock';
import { clearPerTabSession, getAuthItem } from '@/lib/auth-storage';
import { config } from '@/lib/config';
import { LOCAL_STORAGE_KEYS } from '@/lib/constants';
import { isChromeExtensionClient } from '@/lib/embed-client';
import {
  getMentorIdFromUrl,
  sendMessageToParentWebsite,
  sharesStorageWithParent,
} from '@/lib/utils';

let inFlight: Promise<boolean> | null = null;
let openAgentId: string | null = null;

const DEAD_HOST_SESSION_KEY = 'ibl_dead_host_session';
const VERIFY_TIMEOUT_MS = 5_000;

/**
 * Embedded only: ask the host page for new tokens and wait for them. A host
 * that never answers leaves every request on a token the server refuses, so
 * the user is asked to sign in again instead (iblai/iblai-platform#3074).
 *
 * Callers share one request: a second round-trip would supersede the first,
 * whose waiter would then never settle.
 */
export function refreshSessionFromHost(): Promise<boolean> {
  if (!inFlight) {
    sendMessageToParentWebsite({ authExpired: true });
    inFlight = beginAuthRecoveryRoundTrip()
      .then(async (ok) => {
        if (ok || !hadSignedInSession()) return ok;
        const mayBeGuest = canContinueSignedOut();
        const signIn = mayBeGuest ? await checkSavedSignIn() : 'unknown';
        if (signIn === 'works') return true;
        rememberDeadHostSession();
        requireSignIn(signIn === 'refused' ? continueSignedOut : undefined);
        return false;
      })
      .finally(() => {
        inFlight = null;
      });
  }
  return inFlight;
}

/** Set from an agent's public settings: `open` when anyone may open it. */
export function setAgentOpensWithoutSignIn(
  mentorId: string,
  open: boolean,
): void {
  openAgentId = open ? mentorId : null;
  if (isSignInRequired() && canContinueSignedOut()) void letPromptBeClosed();
}

// The prompt went up before the agent's settings loaded. A page that has gone
// quiet sends no other request that would decide this again.
async function letPromptBeClosed(): Promise<void> {
  const signIn = await checkSavedSignIn();
  if (signIn === 'refused' && isSignInRequired() && canContinueSignedOut())
    requireSignIn(continueSignedOut);
}

// The answer is kept with its agent: the settings of the next agent can fail
// to load, and the last agent's answer says nothing about it.
function canContinueSignedOut(): boolean {
  return (
    openAgentId !== null &&
    openAgentId === getMentorIdFromUrl() &&
    isOnAnotherSite()
  );
}

// Only a frame on another site has storage of its own. An agent panel shares
// the main window's, and a page on the app's own domain shares an app tab's,
// so clearing it there would sign the person out of the app itself. The Chrome
// extension opens its own sign-in window, which can outlast our wait. A host
// we cannot identify gets the sign-in prompt.
function isOnAnotherSite(): boolean {
  if (sharesStorageWithParent()) return false;
  if (isChromeExtensionClient(new URLSearchParams(window.location.search)))
    return false;
  return hostOrigins().some(
    (origin) =>
      /^https?:/.test(origin) &&
      siteOf(origin) !== siteOf(window.location.origin),
  );
}

// Firefox may not have `ancestorOrigins`; the referrer names the direct host.
function hostOrigins(): string[] {
  if (window.location.ancestorOrigins)
    return Array.from(window.location.ancestorOrigins);
  return document.referrer ? [new URL(document.referrer).origin] : [];
}

// Too broad under suffixes like `edu.au`, which only errs towards the prompt.
function siteOf(origin: string): string {
  return new URL(origin).hostname.split('.').slice(-2).join('.');
}

// A request sent before the host's new sign-in arrived is still refused, and
// by then the saved sign-in is the new one. Ask before dropping it.
async function checkSavedSignIn(): Promise<'works' | 'refused' | 'unknown'> {
  const token = getAuthItem(LOCAL_STORAGE_KEYS.DM_TOKEN_KEY);
  try {
    const response = await fetch(`${config.dmUrl()}/api/core/token/verify/`, {
      headers: { Authorization: `Token ${token}` },
      signal: AbortSignal.timeout(VERIFY_TIMEOUT_MS),
    });
    if (getAuthItem(LOCAL_STORAGE_KEYS.DM_TOKEN_KEY) !== token) return 'works';
    if (response.ok) return 'works';
    return refusesSignIn(response) ? 'refused' : 'unknown';
  } catch {
    return 'unknown';
  }
}

// Older backends answer a dead sign-in with 403, newer ones with 401. A
// firewall's 403 is a web page and says nothing about the sign-in.
function refusesSignIn({ status, headers }: Response): boolean {
  if (status === 401) return true;
  return (
    status === 403 &&
    Boolean(headers.get('content-type')?.includes('application/json'))
  );
}

// The person closed the sign-in prompt on an agent that opens for anyone: load
// again as a visitor, keeping nothing of the one who was signed in (their
// conversations are saved here too). The dead-session marker keeps the host's
// re-sent copy from coming back.
function continueSignedOut(): void {
  clearPerTabSession();
  window.localStorage.clear();
  window.location.reload();
}

// A shared link's 401s come from visiting another tenant, not from an expired
// sign-in, and someone who never signed in has nothing to sign back in to.
function hadSignedInSession(): boolean {
  if (new URLSearchParams(window.location.search).get('token')) return false;
  return Boolean(getAuthItem(LOCAL_STORAGE_KEYS.DM_TOKEN_KEY));
}

function sessionFingerprint(dm: unknown): string {
  return String(dm);
}

// The host re-sends the session it could not refresh every time this frame
// announces itself (`ready`), which would swap a session the user signed in to
// themselves back for the dead one.
function rememberDeadHostSession(): void {
  try {
    sessionStorage.setItem(
      DEAD_HOST_SESSION_KEY,
      sessionFingerprint(getAuthItem(LOCAL_STORAGE_KEYS.DM_TOKEN_KEY)),
    );
  } catch {
    // Storage blocked: the prompt still shows.
  }
}

/** True for the session the host already failed to refresh. */
export function isDeadHostSession(payload: { dm_token?: unknown }): boolean {
  try {
    return (
      sessionStorage.getItem(DEAD_HOST_SESSION_KEY) ===
      sessionFingerprint(payload.dm_token)
    );
  } catch {
    return false;
  }
}
