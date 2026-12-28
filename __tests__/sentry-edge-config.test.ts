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

describe('sentry.edge.config', () => {
  beforeEach(() => {
    vi.resetModules();
    init.mockClear();
    captureConsoleIntegration.mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // Console errors carry per-person parts; without this hook each became its
  // own Sentry issue (iblai/iblai-platform#3073).
  it('groups console errors with the shared fingerprint hook', async () => {
    await import('../sentry.edge.config');
    const { sentryBeforeSend } = await import('../lib/sentry-fingerprint');

    expect(init).toHaveBeenCalledTimes(1);
    expect(init.mock.calls[0][0].beforeSend).toBe(sentryBeforeSend);
  });

  it('does not initialize Sentry in development', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('NEXT_PUBLIC_IBL_SENTRY_DEV', '');

    vi.resetModules();
    await import('../sentry.edge.config');

    expect(init).not.toHaveBeenCalled();
  });

  it('sends console errors to Sentry with the default DSN', async () => {
    await import('../sentry.edge.config');

    expect(captureConsoleIntegration).toHaveBeenCalledWith({
      levels: ['error'],
    });
    expect(init.mock.calls[0][0]).toMatchObject({
      dsn: 'https://f953ef66c4e0d5bda480069132dc9aee@sentry.ibl.network/33',
      integrations: [{ name: 'CaptureConsole' }],
    });
  });
});
