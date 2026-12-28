import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const init = vi.fn();
const captureConsoleIntegration = vi.fn(() => ({ name: 'CaptureConsole' }));

vi.mock('@sentry/nextjs', () => ({
  init,
  captureConsoleIntegration,
}));

vi.mock('../lib/config', () => ({
  getEnv: (_key: string, fallback?: string) => fallback,
}));

describe('sentry.server.config', () => {
  beforeEach(() => {
    vi.resetModules();
    init.mockClear();
    captureConsoleIntegration.mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('groups console errors with the shared fingerprint hook', async () => {
    await import('../sentry.server.config');
    const { sentryBeforeSend } = await import('../lib/sentry-fingerprint');

    expect(init).toHaveBeenCalledTimes(1);
    expect(init.mock.calls[0][0].beforeSend).toBe(sentryBeforeSend);
  });

  it('ignores the known server noise', async () => {
    await import('../sentry.server.config');
    const { SERVER_IGNORED_ERRORS } = await import(
      '../lib/sentry-server-filters'
    );

    expect(init.mock.calls[0][0].ignoreErrors).toBe(SERVER_IGNORED_ERRORS);
  });

  it('does not initialize Sentry in development', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('NEXT_PUBLIC_IBL_SENTRY_DEV', '');

    vi.resetModules();
    await import('../sentry.server.config');

    expect(init).not.toHaveBeenCalled();
  });
});
