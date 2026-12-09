import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mockSendMessageToParentWebsite = vi.fn();
const mockGetAuthItem = vi.fn();

vi.mock('@/lib/utils', () => ({
  sendMessageToParentWebsite: (p: unknown) => mockSendMessageToParentWebsite(p),
}));

vi.mock('@/lib/auth-storage', () => ({
  getAuthItem: (key: string) => mockGetAuthItem(key),
}));

import {
  clearSignInRequired,
  isSignInRequired,
  resolveAuthRecovery,
} from '@/lib/auth-recovery-lock';
import {
  isDeadHostSession,
  refreshSessionFromHost,
} from '../host-session-refresh';

const HOST_TIMEOUT_MS = 10_000;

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

    expect(
      isDeadHostSession({ axd_token: 'axd-1', dm_token: 'dead-token' }),
    ).toBe(true);
    expect(
      isDeadHostSession({ axd_token: 'axd-1', dm_token: 'new-token' }),
    ).toBe(false);
  });

  it('asks nothing when the host sends new tokens in time', async () => {
    const refresh = refreshSessionFromHost();
    resolveAuthRecovery(true);

    await expect(refresh).resolves.toBe(true);
    await vi.advanceTimersByTimeAsync(HOST_TIMEOUT_MS);
    expect(isSignInRequired()).toBe(false);
    expect(
      isDeadHostSession({ axd_token: 'axd-1', dm_token: 'dead-token' }),
    ).toBe(false);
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
    expect(
      isDeadHostSession({ axd_token: 'axd-1', dm_token: 'dead-token' }),
    ).toBe(false);
  });
});
