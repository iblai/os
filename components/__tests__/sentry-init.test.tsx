import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { sentryBeforeSend } from '@/lib/sentry-fingerprint';

const sentry = vi.hoisted(() => ({
  init: vi.fn(),
  close: vi.fn(),
  getClient: vi.fn(),
  captureConsoleIntegration: vi.fn(() => ({ name: 'CaptureConsole' })),
}));

vi.mock('@sentry/nextjs', () => sentry);
vi.mock('@/lib/config', () => ({
  getEnv: (_key: string, fallback?: string) => fallback,
}));

import { SentryInit } from '../sentry-init';

describe('SentryInit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('groups console errors with the shared fingerprint hook when it starts Sentry', () => {
    sentry.getClient.mockReturnValue(undefined);

    render(<SentryInit />);

    expect(sentry.init).toHaveBeenCalledTimes(1);
    expect(sentry.init.mock.calls[0][0].beforeSend).toBe(sentryBeforeSend);
  });

  it('restarts Sentry with the hook when the build-time address differs', () => {
    sentry.getClient.mockReturnValue({
      getOptions: () => ({ dsn: 'https://old@sentry.example.com/1' }),
    });

    render(<SentryInit />);

    expect(sentry.close).toHaveBeenCalledTimes(1);
    expect(sentry.init.mock.calls[0][0].beforeSend).toBe(sentryBeforeSend);
  });

  it('leaves a client already on the runtime address alone', () => {
    sentry.getClient.mockReturnValue({
      getOptions: () => ({
        dsn: 'https://f953ef66c4e0d5bda480069132dc9aee@sentry.ibl.network/33',
      }),
    });

    render(<SentryInit />);

    expect(sentry.init).not.toHaveBeenCalled();
  });
});
