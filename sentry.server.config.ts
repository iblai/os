import * as Sentry from '@sentry/nextjs';
import { getEnv } from './lib/config';
import { sentryBeforeSend } from './lib/sentry-fingerprint';

Sentry.init({
  dsn: getEnv(
    'NEXT_PUBLIC_IBL_SENTRY_DSN',
    'https://f953ef66c4e0d5bda480069132dc9aee@sentry.ibl.network/33',
  ),
  integrations: [Sentry.captureConsoleIntegration({ levels: ['error'] })],
  beforeSend: sentryBeforeSend,
  tracesSampleRate: 1.0,
  normalizeDepth: 3,
  environment: process.env.NODE_ENV,
});
