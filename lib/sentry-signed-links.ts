// A shared file's link (iblai/iblai-platform#3000) opens the file for anyone
// who holds it, with no sign-in, for up to a day: the permission is the
// signature in its query string. Sentry's own filter only knows parameter
// names like `token` or `key`, so these would be sent whole.
const SIGNING_PARAM = /[?&](?:sig|signature|x-amz-[a-z-]+|x-goog-[a-z-]+)=/i;

/** The address without its query and fragment when the query signs it. */
export function withoutSignedQuery(url: string): string {
  if (!SIGNING_PARAM.test(url)) return url;
  const queryStart = url.search(/[?#]/);
  return queryStart === -1 ? '' : url.slice(0, queryStart);
}

/**
 * `record` with `withoutSignedQuery` applied to the named string fields. The
 * same object comes back when nothing changed; it is never changed in place,
 * since Sentry shares these objects between its own handlers.
 */
export function withoutSignedQueries<T extends Record<string, unknown>>(
  record: T,
  keys: readonly string[],
): T {
  let scrubbed = record;
  for (const key of keys) {
    const value = record[key];
    if (typeof value !== 'string') continue;
    const clean = withoutSignedQuery(value);
    if (clean !== value) scrubbed = { ...scrubbed, [key]: clean };
  }
  return scrubbed;
}
