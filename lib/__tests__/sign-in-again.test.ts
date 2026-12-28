import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mockIsInIframe = vi.fn();
const mockGetAuthItem = vi.fn();
const snapshot = { axd_token: 'new-axd', dm_token: 'new-dm', tenant: 'acme' };

const mockSaveUserObjectToLocalStorage = vi.fn();

vi.mock('@/lib/utils', () => ({
  isInIframe: () => mockIsInIframe(),
  saveUserObjectToLocalStorage: (p: unknown) =>
    mockSaveUserObjectToLocalStorage(p),
}));

vi.mock('@iblai/iblai-js/web-utils', () => ({
  AUTH_TOKENS_UPDATED_EVENT: 'ibl:auth-tokens-updated',
}));

vi.mock('@/lib/auth-storage', () => ({
  getAuthItem: (key: string) => mockGetAuthItem(key),
  getPerTabAuthSnapshot: () => snapshot,
}));

vi.mock('@/lib/token-refresh', () => ({
  tokenRefreshUrl: (returnPath?: string) =>
    `https://auth.ibl.ai/login/complete?redirect-path=${encodeURIComponent(
      returnPath ?? '/platform/acme/bot?embed=true',
    )}`,
}));

import {
  clearSignInRequired,
  isSignInRequired,
  requireSignIn,
} from '@/lib/auth-recovery-lock';
import { acceptSignIn, handOffSignIn, signInAgain } from '../sign-in-again';

const realLocation = window.location;

function goTo(href: string) {
  const url = new URL(href);
  Object.defineProperty(window, 'location', {
    value: {
      href: url.href,
      origin: url.origin,
      pathname: url.pathname,
      search: url.search,
    },
    writable: true,
    configurable: true,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockIsInIframe.mockReturnValue(true);
  mockGetAuthItem.mockReturnValue('new-dm');
  goTo('https://os.ibl.ai/platform/acme/bot?embed=true');
});

afterEach(() => {
  vi.restoreAllMocks();
  window.name = '';
  Object.defineProperty(window, 'location', {
    value: realLocation,
    writable: true,
    configurable: true,
  });
  Object.defineProperty(window, 'opener', {
    value: null,
    writable: true,
    configurable: true,
  });
});

describe('signInAgain', () => {
  it('signs an embedded chat in through a window of its own that returns to this chat', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue({} as Window);

    signInAgain();

    expect(open).toHaveBeenCalledTimes(1);
    const [url, name, features] = open.mock.calls[0];
    const returnPath = new URL(String(url)).searchParams.get('redirect-path');
    expect(returnPath).toBe('/platform/acme/bot?embed=true&sign-in-handoff=1');
    expect(name).toBe('ibl-sign-in');
    expect(features).toContain('popup');
    expect(window.location.href).toBe(
      'https://os.ibl.ai/platform/acme/bot?embed=true',
    );
  });

  it('signs in inside the frame when the window is blocked', () => {
    vi.spyOn(window, 'open').mockReturnValue(null);

    signInAgain();

    expect(window.location.href).toBe(
      'https://auth.ibl.ai/login/complete?redirect-path=%2Fplatform%2Facme%2Fbot%3Fembed%3Dtrue',
    );
  });

  // A panel whose address has been stripped by an in-frame navigation. Without
  // the embed context on the return path `/sso-login-complete` discards it and
  // the frame lands on whatever origin-wide `redirect-to` holds; without the
  // marker it comes back looking like a host page's embed and the agent's own
  // scripts run in this person's signed-in frame.
  it('returns a panel to a path that still says it is one', () => {
    goTo('https://os.ibl.ai/platform/acme/bot');
    window.name = 'ibl-agent-panel';
    vi.spyOn(window, 'open').mockReturnValue(null);

    signInAgain();

    const returnPath = decodeURIComponent(
      new URL(window.location.href).searchParams.get('redirect-path') ?? '',
    );
    expect(returnPath).toContain('agent-panel=true');
    expect(returnPath).toContain('embed=true');
  });

  it('goes straight to the auth app outside a frame', () => {
    mockIsInIframe.mockReturnValue(false);
    const open = vi.spyOn(window, 'open');

    signInAgain();

    expect(open).not.toHaveBeenCalled();
    expect(window.location.href).toContain(
      'https://auth.ibl.ai/login/complete',
    );
  });
});

describe('handOffSignIn', () => {
  function openedBy() {
    const opener = { postMessage: vi.fn() };
    Object.defineProperty(window, 'opener', {
      value: opener,
      writable: true,
      configurable: true,
    });
    return opener;
  }

  it('gives the new session to the chat that opened the window, then closes it', () => {
    goTo('https://os.ibl.ai/platform/acme/bot?embed=true&sign-in-handoff=1');
    const opener = openedBy();
    const close = vi.spyOn(window, 'close').mockImplementation(() => {});

    expect(handOffSignIn()).toBe(true);

    expect(opener.postMessage).toHaveBeenCalledWith(
      { type: 'ibl:sign-in-complete', payload: snapshot },
      'https://os.ibl.ai',
    );
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('does nothing on a page that is not a sign-in window', () => {
    const opener = openedBy();
    const close = vi.spyOn(window, 'close').mockImplementation(() => {});

    expect(handOffSignIn()).toBe(false);
    expect(opener.postMessage).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
  });

  it('stays open when nothing opened it', () => {
    goTo('https://os.ibl.ai/platform/acme/bot?embed=true&sign-in-handoff=1');
    const close = vi.spyOn(window, 'close').mockImplementation(() => {});

    expect(handOffSignIn()).toBe(false);
    expect(close).not.toHaveBeenCalled();
  });

  it('sends nothing before the sign-in has finished', () => {
    goTo('https://os.ibl.ai/platform/acme/bot?embed=true&sign-in-handoff=1');
    mockGetAuthItem.mockReturnValue(null);
    const opener = openedBy();

    expect(handOffSignIn()).toBe(false);
    expect(opener.postMessage).not.toHaveBeenCalled();
  });
});

describe('acceptSignIn', () => {
  afterEach(() => clearSignInRequired());

  it('installs the session from our own sign-in window, closes the prompt and re-checks in place', () => {
    requireSignIn();
    const onTokens = vi.fn();
    window.addEventListener('ibl:auth-tokens-updated', onTokens);

    acceptSignIn(snapshot, 'https://os.ibl.ai');

    expect(mockSaveUserObjectToLocalStorage).toHaveBeenCalledWith(snapshot);
    expect(isSignInRequired()).toBe(false);
    expect(onTokens).toHaveBeenCalledTimes(1);
    window.removeEventListener('ibl:auth-tokens-updated', onTokens);
  });

  it('ignores a session from another site', () => {
    requireSignIn();

    acceptSignIn(snapshot, 'https://evil.example');

    expect(mockSaveUserObjectToLocalStorage).not.toHaveBeenCalled();
    expect(isSignInRequired()).toBe(true);
  });

  it('ignores a message without a session', () => {
    acceptSignIn({} as Record<string, string>, 'https://os.ibl.ai');
    expect(mockSaveUserObjectToLocalStorage).not.toHaveBeenCalled();
  });
});
