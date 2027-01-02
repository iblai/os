import * as Sentry from '@sentry/nextjs';
import { getEnv } from './lib/config';
import { sentryBeforeSend } from './lib/sentry-fingerprint';
import { SERVER_IGNORED_ERRORS } from './lib/sentry-server-filters';
import { sentryEnabled } from './lib/sentry-enabled';

if (sentryEnabled) {
  Sentry.init({
    dsn: getEnv(
      'NEXT_PUBLIC_IBL_SENTRY_DSN',
      'https://f953ef66c4e0d5bda480069132dc9aee@sentry.ibl.network/33',
    ),
    integrations: [Sentry.captureConsoleIntegration({ levels: ['error'] })],
    beforeSend: sentryBeforeSend,
    ignoreErrors: SERVER_IGNORED_ERRORS,
    tracesSampleRate: 1.0,
    normalizeDepth: 3,
    environment: process.env.NODE_ENV,
  });
}
