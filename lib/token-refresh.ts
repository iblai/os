import { config } from '@/lib/config';
import { getAuthItem } from '@/lib/auth-storage';
import { LOCAL_STORAGE_KEYS } from '@/lib/constants';
import { getTenantKeyFromUrl } from '@/lib/utils';

/**
 * Where to send someone whose app tokens have expired.
 *
 * The auth app's `/login/complete` IS the refresh endpoint: given a tenant it
 * mints a fresh axd/dm pair through the consolidated-token proxy and hands
 * them back at `/sso-login-complete` with the rest of the session. It does not
 * clear anything, so this is a refresh, not a logout — the user keeps their
 * session and lands back where they were.
 *
 * The edX JWT is NOT forwarded. The auth app already has what it needs: a copy
 * of that JWT in its own storage, which it sends as `Authorization`, and its
 * calls go out with credentials besides. Ours only duplicated that — and the
 * direction of travel is for it to stop handing the JWT to apps at all.
 *
 * With neither, the mint 401s and the auth app sends the user to sign in
 * again, which returns them here.
 */
export function tokenRefreshUrl(
  returnPath = `${window.location.pathname}${window.location.search}`,
): string {
  // Trimmed with a loop, not /\/+$/: that pattern backtracks quadratically on
  // a long run of slashes (CodeQL js/polynomial-redos).
  let base = config.authUrl();
  while (base.endsWith('/')) base = base.slice(0, -1);

  const params = new URLSearchParams({
    'redirect-to': window.location.origin,
    'redirect-path': returnPath,
  });

  // The tenant to mint for. `current_tenant` is the active one; `tenant` is
  // only the default slug, so it is the fallback rather than the first choice.
  const currentTenant = getAuthItem(LOCAL_STORAGE_KEYS.CURRENT_TENANT);
  let tenantKey = '';
  if (currentTenant) {
    try {
      tenantKey = (JSON.parse(currentTenant) as { key?: string })?.key ?? '';
    } catch {
      tenantKey = currentTenant;
    }
  }
  tenantKey ||= getAuthItem(LOCAL_STORAGE_KEYS.DEFAULT_TENANT) ?? '';
  // An embed that went on as a guest has neither saved.
  tenantKey ||= getTenantKeyFromUrl() ?? '';
  if (tenantKey) params.set('tenant', tenantKey);

  // Deliberately no `token`: we do not hand the edX JWT back to the auth app.
  // It does not need one — it authorises the mint with its own stored copy,
  // read back on its own origin. Failing that it sends the user to sign in,
  // which still returns them here.
  return `${base}/login/complete?${params}`;
}
