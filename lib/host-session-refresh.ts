import {
  beginAuthRecoveryRoundTrip,
  requireSignIn,
} from '@/lib/auth-recovery-lock';
import {
  getAuthItem,
  PER_TAB_AUTH_KEYS,
  removeAuthItem,
} from '@/lib/auth-storage';
import { LOCAL_STORAGE_KEYS } from '@/lib/constants';
import {
  getMentorIdFromUrl,
  sendMessageToParentWebsite,
  sharesStorageWithParent,
} from '@/lib/utils';

let inFlight: Promise<boolean> | null = null;
let openAgentId: string | null = null;

const DEAD_HOST_SESSION_KEY = 'ibl_dead_host_session';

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
      .then((ok) => {
        if (!ok && hadSignedInSession()) {
          rememberDeadHostSession();
          if (canContinueSignedOut()) continueSignedOut();
          else requireSignIn();
        }
        return ok;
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
}

// An agent panel shares the main window's storage, so clearing it would sign
// the person out of the whole app. The answer is kept with its agent: the settings of the next agent can fail
// to load, and the last agent's answer says nothing about it.
function canContinueSignedOut(): boolean {
  return (
    openAgentId !== null &&
    openAgentId === getMentorIdFromUrl() &&
    !sharesStorageWithParent()
  );
}

// The agent opens for anyone, so a dead sign-in should not stand between the
// visitor and the chat: drop it and load again as a visitor who never signed
// in. The dead-session marker keeps the host's re-sent copy from coming back.
function continueSignedOut(): void {
  PER_TAB_AUTH_KEYS.forEach(removeAuthItem);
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
