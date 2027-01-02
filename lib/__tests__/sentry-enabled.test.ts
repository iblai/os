import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const load = async () => {
  vi.resetModules();
  return (await import('../sentry-enabled')).sentryEnabled;
};

describe('sentryEnabled', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('is on in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_IBL_SENTRY_DEV', '');

    expect(await load()).toBe(true);
  });

  it('is off in development, so no local session is recorded', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('NEXT_PUBLIC_IBL_SENTRY_DEV', '');

    expect(await load()).toBe(false);
  });

  it('can be switched back on in development to work on Sentry itself', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('NEXT_PUBLIC_IBL_SENTRY_DEV', 'true');

    expect(await load()).toBe(true);
  });

  it('treats any other value of the opt-in as unset', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('NEXT_PUBLIC_IBL_SENTRY_DEV', '1');

    expect(await load()).toBe(false);
  });

  // Vitest runs with NODE_ENV=test, and the existing sentry.*.config tests
  // assert that init() still runs under it.
  it('is on under test', async () => {
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('NEXT_PUBLIC_IBL_SENTRY_DEV', '');

    expect(await load()).toBe(true);
  });
});
