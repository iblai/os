import { AUTH_TOKENS_UPDATED_EVENT } from '@iblai/iblai-js/web-utils';
import {
  clearAuthRecovery,
  clearSignInRequired,
} from '@/lib/auth-recovery-lock';
import { getAuthItem, getPerTabAuthSnapshot } from '@/lib/auth-storage';
import { LOCAL_STORAGE_KEYS } from '@/lib/constants';
import { embedContextQuery } from '@/lib/embed-context';
import { tokenRefreshUrl } from '@/lib/token-refresh';
import { isInIframe, saveUserObjectToLocalStorage } from '@/lib/utils';

export const SIGN_IN_COMPLETE = 'ibl:sign-in-complete';
const HANDOFF_PARAM = 'sign-in-handoff';
const SIGN_IN_WINDOW = 'ibl-sign-in';

/**
 * Inside another site's page the auth app runs as a third party: it cannot see
 * the user's sign-in there and asks for a password instead. A window of its
 * own can, so an embedded chat signs in through one, which sends the new
 * session back and closes (`handOffSignIn`). The return path keeps the frame's
 * `embed=true`, which is what lets `/sso-login-complete` honour it.
 */
function framedReturnPath(handOff: boolean): string {
  const url = new URL(window.location.href);
  // Only a window that has an opener can hand the session back.
  if (handOff) url.searchParams.set(HANDOFF_PARAM, '1');
  // The frame may have navigated somewhere that dropped the embed context:
  // without `embed=true` `/sso-login-complete` will not honour the return path
  // at all, and without the panel marker the frame comes back looking like a
  // host page's embed, which runs the agent's own scripts in it.
  const context = new URLSearchParams(embedContextQuery().replace(/^\?/, ''));
  context.forEach((value, key) => {
    if (!url.searchParams.has(key)) url.searchParams.set(key, value);
  });
  return `${url.pathname}${url.search}`;
}

export function signInAgain(): void {
  if (isInIframe()) {
    const popup = window.open(
      tokenRefreshUrl(framedReturnPath(true)),
      SIGN_IN_WINDOW,
      'popup,width=480,height=720',
    );
    if (popup) return;
    // Blocked: the frame itself leaves for the auth app, so it must carry the
    // same path. Without one it comes back on whatever origin-wide
    // `redirect-to` holds, unmarked.
    window.location.href = tokenRefreshUrl(framedReturnPath(false));
    return;
  }
  window.location.href = tokenRefreshUrl();
}

/**
 * In the sign-in window: give the new session to the chat that opened it and
 * close. The target origin is ours, so only that chat can receive it.
 */
export function handOffSignIn(): boolean {
  if (new URLSearchParams(window.location.search).get(HANDOFF_PARAM) !== '1') {
    return false;
  }
  if (!window.opener || !getAuthItem(LOCAL_STORAGE_KEYS.DM_TOKEN_KEY)) {
    return false;
  }
  window.opener.postMessage(
    { type: SIGN_IN_COMPLETE, payload: getPerTabAuthSnapshot() },
    window.location.origin,
  );
  window.close();
  return true;
}

/**
 * In the chat: install the session the sign-in window sent. When the chat
 * shares storage with that window the tokens are already there, so this never
 * skips an unchanged session the way the host's messages are skipped.
 */
export function acceptSignIn(
  payload: Record<string, string> | undefined,
  origin: string,
): void {
  if (origin !== window.location.origin || !payload?.axd_token) return;
  saveUserObjectToLocalStorage(payload);
  clearAuthRecovery();
  clearSignInRequired();
  window.dispatchEvent(new Event(AUTH_TOKENS_UPDATED_EVENT));
}
