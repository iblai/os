'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';
import { getEnv } from '@/lib/config';
import { sentryBeforeSend } from '@/lib/sentry-fingerprint';
import { sentryEnabled } from '@/lib/sentry-enabled';

export function SentryInit() {
  useEffect(() => {
    // With the build-time plugin skipped there is no client yet, so without
    // this the dev opt-out leaks: we would start one here.
    if (!sentryEnabled) return;

    const currentClient = Sentry.getClient();
    let dsn: string | undefined;
    if (currentClient) {
      const options = currentClient.getOptions();
      dsn = options.dsn;
    }
    const runtimeDsn = getEnv(
      'NEXT_PUBLIC_IBL_SENTRY_DSN',
      'https://f953ef66c4e0d5bda480069132dc9aee@sentry.ibl.network/33',
    );
    if (!Sentry.getClient() || (dsn && dsn !== runtimeDsn)) {
      Sentry.close();
      Sentry.init({
        dsn: runtimeDsn,
        integrations: [Sentry.captureConsoleIntegration({ levels: ['error'] })],
        beforeSend: sentryBeforeSend,
        tracesSampleRate: 1.0,
        normalizeDepth: 3,
        environment: getEnv('NODE_ENV'),
      });
    }
  }, []);

  return null;
}
