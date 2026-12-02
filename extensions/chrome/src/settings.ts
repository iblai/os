import { type ResolvedBrand, resolveBrand } from './brand';

/**
 * The deployment profile the build resolved, injected by the vite configs'
 * `define`. The identifier does not exist under vitest, and a build run without
 * a profile is the ibl.ai build — both land on the same fallback, which is why
 * every default below is still the value this extension has always shipped.
 *
 * Read from here rather than re-resolved per module: the panel and the service
 * worker are separate bundles, and a second resolution is a second place for
 * them to disagree about which deployment they are talking to.
 */
declare const __IBL_BRAND__: ResolvedBrand | undefined;

export const BRAND: ResolvedBrand =
  typeof __IBL_BRAND__ === 'undefined'
    ? resolveBrand(null, { VITE_MENTOR_URL: import.meta.env.VITE_MENTOR_URL })
    : __IBL_BRAND__;

/**
 * The platform base domain the DM hosts derive from, unless the profile named
 * them outright. Kept as an export because it is how the panel identifies its
 * deployment in a log line; the hosts themselves come from `BRAND`.
 */
export const PLATFORM_DOMAIN = BRAND.platformDomain;

/**
 * The web app the panel iframes. `https://os.ibl.ai` is the official one. Point
 * a client build at theirs with `mentorUrl` in `brands/<key>.json`, or this
 * machine's build at `pnpm dev` with `VITE_MENTOR_URL` in `.env.local` — see
 * `brands/README.md` and `.env.example`.
 *
 * A build with neither is therefore the production build, which is what the
 * release workflow runs: shipping a panel pointed at localhost is no longer
 * something anyone has to remember not to do.
 *
 * The same value reaches the manifest's `frame-src` through the build (see
 * `brand.ts`), so this host is framed rather than blocked by CSP.
 */
export const MENTOR_URL = BRAND.mentorUrl;

export interface Settings {
  /**
   * `provider/model` id from GET …/v1/models. Empty until the first run, which
   * picks one with `pickModel` and writes it back — a cache, not a preference.
   */
  model: string;
  /**
   * The top of `MODEL_PREFERENCE` in force when `model` was cached. The worker
   * re-picks when it no longer matches, which is what lets a changed preference
   * reach installs that have already run — the cache is otherwise written once
   * and never invalidated. Storing the preference rather than a version number
   * means the next change to that list invalidates old caches by itself.
   */
  preference: string;
  /**
   * Models this organization turned out not to be able to call — a provider
   * with no key behind it. Remembered so one failure costs one run rather
   * than every run, and so the next pick skips what has already failed.
   */
  unusable: string[];
}

export const DEFAULT_SETTINGS: Settings = {
  model: '',
  preference: '',
  unusable: [],
};

const STORAGE_KEY = 'browse';

export async function loadSettings(): Promise<Settings> {
  const stored = await chrome.storage.local.get(STORAGE_KEY);
  const saved = stored[STORAGE_KEY] as Partial<Settings> | undefined;
  return { ...DEFAULT_SETTINGS, ...saved };
}

export async function saveSettings(
  patch: Partial<Settings>,
): Promise<Settings> {
  const next = { ...(await loadSettings()), ...patch };
  await chrome.storage.local.set({ [STORAGE_KEY]: next });
  return next;
}

/** Completions stream from the ASGI host; the WSGI hosts cannot stream. */
export function completionsBase(): string {
  return BRAND.completionsBase;
}

/**
 * REST bases to try, in order. The platform serves the OpenAI-compat model list
 * from more than one host: the web app reads it off the DM base
 * (`components/chat-input-form/coding-mode-button.tsx` → `config.dmUrl()`) and
 * only the completions proxy uses `asgi.data`, so asking a single host strands
 * the panel on a 403. Mirrors `fetch_tenant_models` in
 * `src-tauri/src/remote_code.rs`, which exists for exactly this reason.
 *
 * A self-hosted platform often answers on one host instead of three, which is
 * what a profile's `apiBases` is for; copied so a caller's default argument
 * cannot mutate the resolved brand.
 */
export function apiBases(): string[] {
  return [...BRAND.apiBases];
}

/**
 * Whether a tab can be driven at all. Not a policy list — `chrome.scripting`
 * refuses to inject into `chrome://`, `chrome-extension://`, `view-source:`,
 * the Web Store and the PDF viewer, so anything outside http(s) would throw
 * instead of failing with a message the model can act on.
 */
/**
 * Pages Chrome refuses to let ANY extension touch even though they are
 * ordinary https — scripting one fails with Chrome's own "The extensions
 * gallery cannot be scripted."
 *
 * The Web Store is the one users actually land on, because reloading an
 * extension leaves it as the active tab: the next run then read the gallery
 * instead of their page, and bounced Chrome's wording into the chat.
 */
export function blockedByBrowser(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const { hostname, pathname } = new URL(url);
    if (hostname === 'chromewebstore.google.com') return true;
    // The pre-2024 gallery, still reachable; only the /webstore tree is blocked.
    return hostname === 'chrome.google.com' && pathname.startsWith('/webstore');
  } catch {
    return false;
  }
}

export function injectable(url: string | undefined): url is string {
  if (!url) return false;
  if (blockedByBrowser(url)) return false;
  try {
    const { protocol } = new URL(url);
    return protocol === 'https:' || protocol === 'http:';
  } catch {
    return false;
  }
}
