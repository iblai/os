import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mockSendMessageToParentWebsite = vi.fn();
const mockGetAuthItem = vi.fn();
const mockClearPerTabSession = vi.fn();
const mockSharesStorageWithParent = vi.fn();
const mockReload = vi.fn();

vi.mock('@/lib/utils', () => ({
  sendMessageToParentWebsite: (p: unknown) => mockSendMessageToParentWebsite(p),
  sharesStorageWithParent: () => mockSharesStorageWithParent(),
  getMentorIdFromUrl: () => 'agent-a',
  isInIframe: () => true,
}));

vi.mock('@/lib/config', async (importOriginal) => {
  const { config } = await importOriginal<typeof import('@/lib/config')>();
  return { config: { ...config, dmUrl: () => 'https://api.test/dm' } };
});

vi.mock('@/lib/auth-storage', () => ({
  getAuthItem: (key: string) => mockGetAuthItem(key),
  clearPerTabSession: () => mockClearPerTabSession(),
}));

import {
  clearSignInRequired,
  getContinueAsGuest,
  isSignInRequired,
  resolveAuthRecovery,
} from '@/lib/auth-recovery-lock';
import {
  isDeadHostSession,
  refreshSessionFromHost,
  setAgentOpensWithoutSignIn,
} from '../host-session-refresh';

const HOST_TIMEOUT_MS = 10_000;

const mockFetch = vi.fn();
let ancestorOrigins: string[] | undefined;
let search = '';

const signInIs = (status: number, contentType = 'application/json') =>
  mockFetch.mockResolvedValue({
    ok: status < 400,
    status,
    headers: new Headers({ 'content-type': contentType }),
  });

async function hostNeverAnswers() {
  const refresh = refreshSessionFromHost();
  await vi.advanceTimersByTimeAsync(HOST_TIMEOUT_MS);
  return refresh;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  clearSignInRequired();
  sessionStorage.clear();
  mockGetAuthItem.mockImplementation(
    (key: string) =>
      ({ axd_token: 'axd-1', dm_token: 'dead-token' })[key] ?? null,
  );
  window.history.replaceState({}, '', '/platform/acme/bot');
  setAgentOpensWithoutSignIn('agent-a', false);
  mockSharesStorageWithParent.mockReturnValue(false);
  ancestorOrigins = ['https://customer.test'];
  search = '';
  signInIs(401);
  vi.stubGlobal('fetch', mockFetch);
  const realLocation = window.location;
  vi.spyOn(window, 'location', 'get').mockImplementation(
    () =>
      ({
        origin: 'https://os.app.test',
        search: search || realLocation.search,
        ancestorOrigins,
        reload: mockReload,
      }) as unknown as Location,
  );
});

afterEach(async () => {
  // Settle anything a test left waiting so the next one starts clean.
  resolveAuthRecovery(false);
  await vi.runAllTimersAsync();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('refreshSessionFromHost', () => {
  it('asks the host for new tokens', () => {
    void refreshSessionFromHost();
    expect(mockSendMessageToParentWebsite).toHaveBeenCalledWith({
      authExpired: true,
    });
  });

  // iblai/iblai-platform#3074: a host that never answered left the user on a
  // token every request refused, with nothing on screen.
  it('asks the user to sign in again when the host never answers', async () => {
    const refresh = refreshSessionFromHost();
    await vi.advanceTimersByTimeAsync(HOST_TIMEOUT_MS);

    await expect(refresh).resolves.toBe(false);
    expect(isSignInRequired()).toBe(true);
  });

  // The host re-sends that same session whenever the frame announces itself,
  // which would undo the user's own sign-in.
  it('remembers the session the host could not refresh', async () => {
    const refresh = refreshSessionFromHost();
    await vi.advanceTimersByTimeAsync(HOST_TIMEOUT_MS);
    await refresh;

    expect(isDeadHostSession({ dm_token: 'dead-token' })).toBe(true);
    expect(isDeadHostSession({ dm_token: 'new-token' })).toBe(false);
  });

  it('asks nothing when the host sends new tokens in time', async () => {
    const refresh = refreshSessionFromHost();
    resolveAuthRecovery(true);

    await expect(refresh).resolves.toBe(true);
    await vi.advanceTimersByTimeAsync(HOST_TIMEOUT_MS);
    expect(isSignInRequired()).toBe(false);
    expect(isDeadHostSession({ dm_token: 'dead-token' })).toBe(false);
  });

  it('asks the host once for callers that overlap', async () => {
    const first = refreshSessionFromHost();
    const second = refreshSessionFromHost();
    expect(second).toBe(first);
    expect(mockSendMessageToParentWebsite).toHaveBeenCalledTimes(1);

    resolveAuthRecovery(true);
    await expect(second).resolves.toBe(true);
  });

  it('asks again once the previous request has settled', async () => {
    const first = refreshSessionFromHost();
    resolveAuthRecovery(true);
    await first;

    void refreshSessionFromHost();
    expect(mockSendMessageToParentWebsite).toHaveBeenCalledTimes(2);
  });

  it('does not ask someone who never signed in', async () => {
    mockGetAuthItem.mockReturnValue(null);
    const refresh = refreshSessionFromHost();
    await vi.advanceTimersByTimeAsync(HOST_TIMEOUT_MS);

    await expect(refresh).resolves.toBe(false);
    expect(isSignInRequired()).toBe(false);
  });

  it('does not ask on a shared link', async () => {
    window.history.replaceState({}, '', '/platform/acme/bot?token=share-1');
    const refresh = refreshSessionFromHost();
    await vi.advanceTimersByTimeAsync(HOST_TIMEOUT_MS);

    await expect(refresh).resolves.toBe(false);
    expect(isSignInRequired()).toBe(false);
  });

  // Some embedded frames get no storage at all; the prompt must still show.
  it('still asks the user to sign in when storage is blocked', async () => {
    const storage = Object.getPrototypeOf(sessionStorage) as Storage;
    const blocked = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
    vi.spyOn(storage, 'setItem').mockImplementation(blocked);
    vi.spyOn(storage, 'getItem').mockImplementation(blocked);

    const refresh = refreshSessionFromHost();
    await vi.advanceTimersByTimeAsync(HOST_TIMEOUT_MS);

    await expect(refresh).resolves.toBe(false);
    expect(isSignInRequired()).toBe(true);
    expect(isDeadHostSession({ dm_token: 'dead-token' })).toBe(false);
  });

  // A dead sign-in held the visitor at a sign-in prompt on an agent anyone may
  // open, after a dozen refused requests.
  describe('on an agent that opens without signing in', () => {
    beforeEach(() => setAgentOpensWithoutSignIn('agent-a', true));

    const expectSignInPrompt = () => {
      expect(isSignInRequired()).toBe(true);
      expect(getContinueAsGuest()).toBeNull();
      expect(mockClearPerTabSession).not.toHaveBeenCalled();
      expect(mockReload).not.toHaveBeenCalled();
    };

    it('drops the dead sign-in only once the person goes on as a guest', async () => {
      await expect(hostNeverAnswers()).resolves.toBe(false);

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.test/dm/api/core/token/verify/',
        expect.objectContaining({
          headers: { Authorization: 'Token dead-token' },
        }),
      );
      expect(isSignInRequired()).toBe(true);
      expect(mockClearPerTabSession).not.toHaveBeenCalled();
      expect(mockReload).not.toHaveBeenCalled();

      getContinueAsGuest()!();
      expect(mockClearPerTabSession).toHaveBeenCalledTimes(1);
      expect(mockReload).toHaveBeenCalledTimes(1);
    });

    // Backends before iblai-dm-pro#3385 answer a dead sign-in with 403.
    it('offers to go on as a guest when an older backend answers 403', async () => {
      signInIs(403);
      await hostNeverAnswers();

      expect(getContinueAsGuest()).not.toBeNull();
    });

    it('keeps nothing of the person, their saved conversation included', async () => {
      localStorage.setItem('session_id', '{"acme:agent-a":"their-session"}');
      await hostNeverAnswers();
      getContinueAsGuest()!();

      expect(localStorage.getItem('session_id')).toBeNull();
    });

    // After the reload the frame announces itself and the host re-sends the
    // same dead session, which must not sign the visitor back in.
    it('still remembers the session the host could not refresh', async () => {
      await hostNeverAnswers();

      expect(isDeadHostSession({ dm_token: 'dead-token' })).toBe(true);
    });

    it('keeps the sign-in when the host sends new tokens in time', async () => {
      const refresh = refreshSessionFromHost();
      resolveAuthRecovery(true);
      await refresh;

      expect(mockFetch).not.toHaveBeenCalled();
      expect(mockReload).not.toHaveBeenCalled();
    });

    // A request sent just before the host's new sign-in arrived is refused
    // when the saved one is already the new one.
    it('keeps a sign-in the server accepts and replays the request', async () => {
      signInIs(200);

      await expect(hostNeverAnswers()).resolves.toBe(true);
      expect(isSignInRequired()).toBe(false);
      expect(mockReload).not.toHaveBeenCalled();
      expect(isDeadHostSession({ dm_token: 'dead-token' })).toBe(false);
    });

    it('keeps a sign-in that arrives while the old one is being checked', async () => {
      mockFetch.mockImplementation(async () => {
        mockGetAuthItem.mockReturnValue('new-token');
        return { ok: false, status: 401 };
      });

      await expect(hostNeverAnswers()).resolves.toBe(true);
      expect(mockReload).not.toHaveBeenCalled();
    });

    it.each([
      ['the check fails', () => mockFetch.mockRejectedValue(new Error('x'))],
      ['the server is down', () => signInIs(502)],
      ['a firewall blocks the check', () => signInIs(403, 'text/html')],
    ])('asks to sign in again when %s', async (_name, arrange) => {
      arrange();
      await hostNeverAnswers();

      expectSignInPrompt();
    });

    // Clearing storage someone else reads would sign them out of the app.
    it.each<[string, () => void]>([
      [
        'in an agent panel',
        () => mockSharesStorageWithParent.mockReturnValue(true),
      ],
      [
        'on a page of the app domain',
        () => (ancestorOrigins = ['https://www.app.test']),
      ],
      [
        'in the Chrome extension',
        () => (ancestorOrigins = ['chrome-extension://abc']),
      ],
      [
        'in a panel that names itself the Chrome extension',
        () => (search = '?client=chrome-extension'),
      ],
      ['when the host is unknown', () => (ancestorOrigins = undefined)],
    ])('asks to sign in again %s', async (_name, arrange) => {
      arrange();
      await hostNeverAnswers();

      expect(mockFetch).not.toHaveBeenCalled();
      expectSignInPrompt();
    });

    it('knows the host by the referrer where ancestorOrigins is missing', async () => {
      ancestorOrigins = undefined;
      vi.spyOn(document, 'referrer', 'get').mockReturnValue(
        'https://customer.test/page',
      );
      await hostNeverAnswers();

      expect(getContinueAsGuest()).not.toBeNull();
    });

    // The next agent's settings can fail to load, leaving this answer behind.
    it('asks to sign in again when the answer is for another agent', async () => {
      setAgentOpensWithoutSignIn('agent-b', true);
      await hostNeverAnswers();

      expectSignInPrompt();
    });
  });

  it('asks to sign in again once the agent stops opening without signing in', async () => {
    setAgentOpensWithoutSignIn('agent-a', true);
    setAgentOpensWithoutSignIn('agent-a', false);
    await hostNeverAnswers();

    expect(isSignInRequired()).toBe(true);
    expect(getContinueAsGuest()).toBeNull();
  });

  // The agent's settings can load after the prompt is already up, on a page
  // that sends nothing else.
  describe('when the agent turns out to open without signing in later', () => {
    beforeEach(async () => {
      await hostNeverAnswers();
      expect(getContinueAsGuest()).toBeNull();
      mockSendMessageToParentWebsite.mockClear();
    });

    it('lets the prompt be closed at once, without asking the host again', async () => {
      setAgentOpensWithoutSignIn('agent-a', true);
      await vi.advanceTimersByTimeAsync(0);

      expect(getContinueAsGuest()).not.toBeNull();
      expect(mockSendMessageToParentWebsite).not.toHaveBeenCalled();

      getContinueAsGuest()!();
      expect(mockReload).toHaveBeenCalledTimes(1);
    });

    it.each<[string, () => void]>([
      ['the server still accepts the sign-in', () => signInIs(200)],
      ['the server is down', () => signInIs(502)],
      [
        'the frame shares storage with the app',
        () => mockSharesStorageWithParent.mockReturnValue(true),
      ],
    ])('keeps the prompt open when %s', async (_name, arrange) => {
      arrange();
      setAgentOpensWithoutSignIn('agent-a', true);
      await vi.advanceTimersByTimeAsync(0);

      expect(isSignInRequired()).toBe(true);
      expect(getContinueAsGuest()).toBeNull();
    });

    it('does not bring the prompt back when new tokens arrive during the check', async () => {
      mockFetch.mockImplementation(async () => {
        clearSignInRequired();
        return {
          ok: false,
          status: 401,
          headers: new Headers({ 'content-type': 'application/json' }),
        };
      });
      setAgentOpensWithoutSignIn('agent-a', true);
      await vi.advanceTimersByTimeAsync(0);

      expect(mockFetch).toHaveBeenCalled();
      expect(isSignInRequired()).toBe(false);
    });

    it('keeps the prompt open when the agent stops opening without signing in during the check', async () => {
      mockFetch.mockImplementation(async () => {
        setAgentOpensWithoutSignIn('agent-a', false);
        return {
          ok: false,
          status: 401,
          headers: new Headers({ 'content-type': 'application/json' }),
        };
      });
      setAgentOpensWithoutSignIn('agent-a', true);
      await vi.advanceTimersByTimeAsync(0);

      expect(mockFetch).toHaveBeenCalled();
      expect(getContinueAsGuest()).toBeNull();
    });
  });
});
