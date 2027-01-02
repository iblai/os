// Dev opts out of Sentry: Session Replay records a DOM mutation per streamed
// token, and there is no DSN to clear — every config falls back to a hardcoded
// one. Set NEXT_PUBLIC_IBL_SENTRY_DEV=true to work on Sentry itself.
//
// Both reads must stay literal `process.env.X` so Next inlines them into the
// client bundle; the flip side is that an image BUILT with NODE_ENV=development
// ships with Sentry off, and needs the opt-in to get it back.
export const sentryEnabled =
  process.env.NEXT_PUBLIC_IBL_SENTRY_DEV === 'true' ||
  process.env.NODE_ENV !== 'development';
