/**
 * The deployment profile: one object holding everything that differs between
 * ibl.ai's own extension and a client's.
 *
 * Build-time safe — no `chrome.*`, no `import.meta.env`, no `node:*` — so the
 * vite configs can import it under plain Node and the panel can read the same
 * resolution the build performed. Anything that touches the filesystem belongs
 * in `../brand-build.ts`; anything that reads an environment belongs in
 * `settings.ts`.
 *
 * Two kinds of client exist and this one shape serves both: a client who owns
 * only the frontend sets `mentorUrl` and stops, inheriting every ibl.ai host
 * below; a client who owns the whole platform sets `platformDomain` and
 * `authUrl` too. That is why every field but `mentorUrl` is optional — a
 * frontend-only profile is three lines, and the defaults it inherits are the
 * exact values this extension shipped before profiles existed.
 */

/** What a `brands/<key>.json` file may contain. */
export interface BrandProfile {
  /** The web app the side panel frames. The one required field. */
  mentorUrl: string;
  /** Replaces "ibl.ai" wherever a person reads it. */
  name?: string;
  /** One string for every locale, or a `{ en, es, … }` map keyed as `_locales/`. */
  description?: string | Record<string, string>;
  /** Bare domain (`acme.com`); every DM host derives from it. */
  platformDomain?: string;
  /** Sign-in host. Required with `platformDomain` — never derived (see below). */
  authUrl?: string;
  lmsUrl?: string;
  /**
   * REST bases to try, in order. Set this when the platform does NOT follow
   * ibl.ai's three-host naming — a self-hosted deployment is often one host,
   * and deriving three from a domain would strand it on 404s.
   */
  apiBases?: string[];
  /** Streaming host. Only the ASGI host can stream, hence its own field. */
  completionsBase?: string;
  /** Extra CSP sources for the platform's own hosts, replacing the derived one. */
  connectSrc?: string[];
  /** Directory of replacement `icon-32.png` / `icon-128.png`, relative to the profile. */
  iconsDir?: string;
  /** Replacement loading mark (an `.svg`), relative to the profile. */
  markSvg?: string;
}

/** A profile with every value filled in. What the build injects and the panel reads. */
export interface ResolvedBrand {
  mentorUrl: string;
  name: string;
  /** Locale key → description, for the locales the profile supplied. */
  description: Record<string, string>;
  platformDomain: string;
  authUrl: string;
  lmsUrl: string;
  apiBases: string[];
  completionsBase: string;
  /** Platform hosts, allowed in `connect-src`, `frame-src` and `child-src`. */
  platformSrc: string[];
  /** Hosts the panel calls that `platformSrc` does not already cover. */
  extraConnectSrc: string[];
  /** Path in the build to a replacement mark, or null for the built-in one. */
  markPath: string | null;
}

export const IBLAI_PLATFORM_DOMAIN = 'iblai.app';

/**
 * ibl.ai's own CSP sources. Two entries rather than one derived from
 * `IBLAI_PLATFORM_DOMAIN` because the platform answers on two domains —
 * `iblai.app` for DM and `ibl.ai` for the apps — which no single domain yields.
 */
export const IBLAI_PLATFORM_SRC = [
  'https://*.iblai.app',
  'https://*.ibl.ai',
] as const;

/** Where a sign-in may be framed. Google and Apple, as the auth app offers. */
export const SSO_SRC = [
  'https://accounts.google.com',
  'https://appleid.apple.com',
] as const;

/** The official app, and what a build with neither a profile nor `.env.local` points at. */
export const DEFAULT_MENTOR_URL = 'https://os.ibl.ai';

/** The locales under `public/_locales`, which a `description` map may key by. */
export const LOCALES: readonly string[] = ['en', 'es', 'fr', 'zh_CN'];

/** Chrome's own manifest limits; a longer value is rejected at upload, not at build. */
const NAME_LIMIT = 75;
const DESCRIPTION_LIMIT = 132;

/**
 * The REST candidates for a deployment that follows ibl.ai's host naming. The
 * platform serves the model list from the DM base and only streams from
 * `asgi.data`, so asking a single host strands the panel on a 403 — the same
 * list, for the same reason, as `fetch_tenant_models` in
 * `src-tauri/src/remote_code.rs`.
 */
export function derivedApiBases(domain: string): string[] {
  return [
    `https://base.manager.${domain}`,
    `https://api.${domain}/dm`,
    `https://asgi.data.${domain}`,
  ];
}

export function derivedCompletionsBase(domain: string): string {
  return `https://asgi.data.${domain}`;
}

function originOf(url: string): string {
  return new URL(url).origin;
}

/**
 * Whether a CSP source list already allows `origin`, including through a host
 * wildcard. Without this every derived host would be appended to `connect-src`
 * literally, and ibl.ai's own policy — where `https://*.iblai.app` covers all
 * of them — would stop matching the one this extension ships today.
 */
export function coveredBy(origin: string, sources: readonly string[]): boolean {
  const { protocol, hostname, port } = new URL(origin);
  return sources.some((source) => {
    if (source === origin) return true;
    const wildcard = /^([a-z]+:)\/\/\*\.([^:]+)(?::(\d+))?$/.exec(source);
    if (!wildcard) return false;
    const [, scheme, domain, sourcePort] = wildcard;
    if (scheme !== protocol) return false;
    // A source with no port covers the scheme's default port only, so an
    // explicit one has to be matched or the host never reaches connect-src.
    if ((sourcePort ?? '') !== port) return false;
    // A CSP host wildcard matches one or more leading labels, never the bare
    // domain: `https://*.ibl.ai` does not allow `https://ibl.ai`.
    return hostname.endsWith(`.${domain}`);
  });
}

const unique = (values: string[]): string[] => [...new Set(values)];

/** `https://*.acme.com:8443` → `https://*.acme.com`. */
const withoutPort = (source: string): string => source.replace(/:\d+$/, '');

/**
 * Fill a profile out into every value the panel and the manifest need.
 *
 * `env` is consulted only when there is no profile: a profile build is wholly
 * determined by its file, so a stray `.env.local` on the machine that runs it
 * cannot reach a client's packaged extension. With no profile the environment
 * behaves exactly as it always has — `VITE_MENTOR_URL` or the official app.
 */
export function resolveBrand(
  profile: BrandProfile | null,
  env: { VITE_MENTOR_URL?: string } = {},
): ResolvedBrand {
  const platformDomain = profile?.platformDomain || IBLAI_PLATFORM_DOMAIN;
  const ownPlatform = platformDomain !== IBLAI_PLATFORM_DOMAIN;

  // `parseProfile` requires both alongside a platform domain; enforced here too
  // because the fallback is ibl.ai's own host, which is the one thing a client
  // build must never quietly use.
  for (const field of ['authUrl', 'lmsUrl'] as const) {
    if (ownPlatform && !profile?.[field]) {
      throw new Error(
        `${field} is required when platformDomain is set — it is never derived from it`,
      );
    }
  }

  const authUrl = profile?.authUrl || `https://login.${IBLAI_PLATFORM_DOMAIN}`;
  const apiBases = profile?.apiBases || derivedApiBases(platformDomain);
  // Naming `apiBases` is the signal that ibl.ai's host spelling does not hold
  // here, so guessing the streaming host from the domain would be the same
  // silent miss `authUrl` and `lmsUrl` are refused for — Cowork would fail at
  // the first agent step, with the wildcard hiding the host from connect-src.
  if (profile?.apiBases && !profile.completionsBase) {
    throw new Error(
      'completionsBase is required when apiBases is set — naming your own ' +
        'REST hosts means the streaming host cannot be derived either',
    );
  }
  const completionsBase =
    profile?.completionsBase || derivedCompletionsBase(platformDomain);
  const platformSrc =
    profile?.connectSrc ||
    (ownPlatform ? [`https://*.${platformDomain}`] : [...IBLAI_PLATFORM_SRC]);

  const description =
    typeof profile?.description === 'string'
      ? { '*': profile.description }
      : profile?.description || {};

  // Never derived from the platform domain — `parseProfile` requires it
  // alongside one, so the fallback is only ever reached by a profile that
  // keeps ibl.ai's platform.
  const lmsUrl = profile?.lmsUrl || `https://learn.${IBLAI_PLATFORM_DOMAIN}`;

  return {
    mentorUrl: profile?.mentorUrl || env.VITE_MENTOR_URL || DEFAULT_MENTOR_URL,
    name: profile?.name || 'ibl.ai',
    description,
    platformDomain,
    authUrl,
    lmsUrl,
    apiBases,
    completionsBase,
    platformSrc,
    extraConnectSrc: unique(
      [authUrl, lmsUrl, completionsBase, ...apiBases]
        .map(originOf)
        .filter((origin) => !coveredBy(origin, platformSrc)),
    ),
    markPath: profile?.markSvg ? 'brand-mark.svg' : null,
  };
}

/**
 * The whole `extension_pages` policy, generated rather than patched.
 *
 * Generating it is what keeps a deployment's hosts off the list of things
 * someone has to remember to edit by hand. `public/manifest.json` carries the
 * ibl.ai policy, pinned to this function's default output by a test.
 */
export function cspFor(brand: ResolvedBrand): string {
  const mentorOrigin = originOf(brand.mentorUrl);
  const platform = brand.platformSrc.join(' ');
  const connect = ["'self'", platform, ...brand.extraConnectSrc]
    .filter(Boolean)
    .join(' ');
  return [
    "script-src 'self'",
    "object-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    `connect-src ${connect}`,
    `frame-src ${[mentorOrigin, platform, SSO_SRC.join(' ')].filter(Boolean).join(' ')}`,
    `child-src ${[mentorOrigin, platform].filter(Boolean).join(' ')}`,
  ].join('; ');
}

/**
 * `host_permissions`. The two wildcards are what let the agent drive any tab;
 * the platform entries are redundant beside them but are what the Web Store
 * listing's permission justification refers to, so they stay.
 */
export function hostPermissionsFor(brand: ResolvedBrand): string[] {
  return [
    // A match pattern takes no port — Chrome refuses to load an extension
    // whose host permission carries one, so a port a CSP source needs is
    // dropped here rather than passed through.
    ...unique(brand.platformSrc.map((source) => `${withoutPort(source)}/*`)),
    'http://*/*',
    'https://*/*',
  ];
}

/** The `_locales` keys a brand's name reaches. */
export const BRANDED_MESSAGES = [
  'appName',
  'appDescription',
  'appDescriptionShort',
  'actionTitle',
  // Painted on the page of every tab a run drives, so a client build that
  // missed it would put ibl.ai's name in front of their users.
  'hudLabel',
] as const;

type Messages = Record<string, { message: string; description?: string }>;

/**
 * A locale's messages with the brand's name in place of ibl.ai's.
 *
 * Substituting into the existing string rather than asking for a translation is
 * what makes a one-line profile ship in all four languages: every locale's
 * `appName`, `appDescription` and `actionTitle` contains the literal "ibl.ai"
 * ("Abrir ibl.ai", "打开 ibl.ai"), so the surrounding sentence survives intact.
 */
export function messagesFor(
  base: Messages,
  brand: ResolvedBrand,
  locale: string,
): Messages {
  if (brand.name === 'ibl.ai' && !Object.keys(brand.description).length) {
    return base;
  }
  const next: Messages = { ...base };
  for (const key of BRANDED_MESSAGES) {
    const entry = next[key];
    if (!entry) continue;
    next[key] = {
      ...entry,
      message: entry.message.split('ibl.ai').join(brand.name),
    };
  }
  const described = brand.description[locale] ?? brand.description['*'];
  if (described && next.appDescription) {
    next.appDescription = { ...next.appDescription, message: described };
  }
  // The limit applies to what Chrome finally reads, and the shipped sentence is
  // already 130 of 132 in French — so any name longer than "ibl.ai" overflows it
  // and the Web Store would reject the package. Fall back to the short form,
  // which is the same sentence's first clause and leaves room for a real name.
  if (
    !described &&
    (next.appDescription?.message.length ?? 0) > DESCRIPTION_LIMIT
  ) {
    const short = next.appDescriptionShort?.message;
    if (short && short.length <= DESCRIPTION_LIMIT) {
      next.appDescription = { ...next.appDescription, message: short };
    }
  }
  const description = next.appDescription?.message;
  if (description && description.length > DESCRIPTION_LIMIT) {
    throw new Error(
      `${locale}: the description is ${description.length} characters once ` +
        `${JSON.stringify(brand.name)} replaces ibl.ai; Chrome allows ` +
        `${DESCRIPTION_LIMIT}. Set "description" in the profile to one that fits.`,
    );
  }
  return next;
}

const ALLOWED_KEYS: ReadonlyArray<keyof BrandProfile> = [
  'mentorUrl',
  'name',
  'description',
  'platformDomain',
  'authUrl',
  'lmsUrl',
  'apiBases',
  'completionsBase',
  'connectSrc',
  'iconsDir',
  'markSvg',
];

class ProfileError extends Error {
  constructor(source: string, message: string) {
    super(`${source}: ${message}`);
    this.name = 'ProfileError';
  }
}

function url(source: string, field: string, value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ProfileError(source, `${field} must be a URL`);
  }
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new ProfileError(
      source,
      `${field} is not a URL: ${JSON.stringify(value)} — include the scheme`,
    );
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new ProfileError(source, `${field} must be http(s): ${value}`);
  }
  if (parsed.protocol === 'http:' && parsed.hostname !== 'localhost') {
    throw new ProfileError(
      source,
      `${field} must be https outside localhost: ${value}`,
    );
  }
  // Trimmed as well as slash-stripped: the checks above run on `value.trim()`,
  // so a trailing space passed them and then survived into the iframe src as
  // `https://os.acme.com /?embed=1`, which frames nothing and errors nowhere.
  return value.trim().replace(/\/+$/, '');
}

function text(
  source: string,
  field: string,
  value: unknown,
  limit: number,
): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ProfileError(source, `${field} must be a non-empty string`);
  }
  if (value.trim().length > limit) {
    throw new ProfileError(
      source,
      `${field} is ${value.trim().length} characters; Chrome allows ${limit}`,
    );
  }
  return value.trim();
}

function urlList(source: string, field: string, value: unknown): string[] {
  if (!Array.isArray(value) || !value.length) {
    throw new ProfileError(source, `${field} must be a non-empty array`);
  }
  return value.map((entry, index) => url(source, `${field}[${index}]`, entry));
}

/**
 * An asset path, resolved against the profile's own directory by the build.
 *
 * Relative only: an absolute path builds on the machine that wrote the profile
 * and nowhere else, which is the opposite of what a committed profile is for.
 * `..` is allowed — a profile beside `profiles/` with its icons in `assets/`
 * is an ordinary layout, and the only files ever read are the two fixed icon
 * names and one `.svg`.
 */
function relativePath(source: string, field: string, value: unknown): string {
  const path = text(source, field, value, 255);
  if (path.startsWith('/') || /^[A-Za-z]:[\\/]/.test(path)) {
    throw new ProfileError(
      source,
      `${field} must be a path relative to the profile, not an absolute one: ${path}`,
    );
  }
  return path;
}

/**
 * Read a profile out of parsed JSON, or throw with the field named.
 *
 * Validation is the whole point of this function: a client-side build that
 * mistypes a host must fail here, naming the field, rather than produce a
 * packaged extension whose panel frames nothing and whose only symptom is a CSP
 * violation in a DevTools console nobody has open. An unknown key is an error
 * for the same reason — a typo'd `platformdomain` would otherwise be silently
 * ignored and the build would quietly point at ibl.ai.
 */
export function parseProfile(raw: unknown, source: string): BrandProfile {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ProfileError(source, 'a profile must be a JSON object');
  }
  const input = raw as Record<string, unknown>;

  for (const key of Object.keys(input)) {
    if (!ALLOWED_KEYS.includes(key as keyof BrandProfile)) {
      throw new ProfileError(
        source,
        `unknown key ${JSON.stringify(key)} — allowed: ${ALLOWED_KEYS.join(', ')}`,
      );
    }
  }

  const profile: BrandProfile = {
    mentorUrl: url(source, 'mentorUrl', input.mentorUrl),
  };

  if (input.name !== undefined) {
    profile.name = text(source, 'name', input.name, NAME_LIMIT);
  }
  if (input.description !== undefined) {
    if (typeof input.description === 'string') {
      profile.description = text(
        source,
        'description',
        input.description,
        DESCRIPTION_LIMIT,
      );
    } else if (
      input.description &&
      typeof input.description === 'object' &&
      !Array.isArray(input.description)
    ) {
      const map: Record<string, string> = {};
      for (const [locale, value] of Object.entries(input.description)) {
        // A locale the extension does not ship is dropped by `messagesFor`,
        // and the ibl.ai sentence goes out in its place — the silent typo the
        // unknown-key check exists to prevent.
        if (locale !== '*' && !LOCALES.includes(locale)) {
          throw new ProfileError(
            source,
            `description has no locale ${JSON.stringify(locale)} — ` +
              `the extension ships ${LOCALES.join(', ')}`,
          );
        }
        map[locale] = text(
          source,
          `description.${locale}`,
          value,
          DESCRIPTION_LIMIT,
        );
      }
      profile.description = map;
    } else {
      throw new ProfileError(
        source,
        'description must be a string or a map of locale to string',
      );
    }
  }
  if (input.platformDomain !== undefined) {
    const domain = text(source, 'platformDomain', input.platformDomain, 255);
    if (
      domain.includes('/') ||
      domain.includes(':') ||
      !domain.includes('.') ||
      domain.startsWith('*') ||
      domain.startsWith('.')
    ) {
      throw new ProfileError(
        source,
        `platformDomain must be a bare domain such as acme.com, not ${JSON.stringify(domain)}` +
          ' — the build adds the wildcard and the scheme',
      );
    }
    profile.platformDomain = domain;
  }
  if (input.authUrl !== undefined) {
    profile.authUrl = url(source, 'authUrl', input.authUrl);
  }
  if (input.lmsUrl !== undefined) {
    profile.lmsUrl = url(source, 'lmsUrl', input.lmsUrl);
  }
  if (input.completionsBase !== undefined) {
    profile.completionsBase = url(
      source,
      'completionsBase',
      input.completionsBase,
    );
  }
  if (input.apiBases !== undefined) {
    profile.apiBases = urlList(source, 'apiBases', input.apiBases);
  }
  if (input.connectSrc !== undefined) {
    if (!Array.isArray(input.connectSrc) || !input.connectSrc.length) {
      throw new ProfileError(source, 'connectSrc must be a non-empty array');
    }
    profile.connectSrc = input.connectSrc.map((entry, index) => {
      const value = text(source, `connectSrc[${index}]`, entry, 255);
      if (!/^https?:\/\/(\*\.)?[^\s/*]+$/.test(value)) {
        throw new ProfileError(
          source,
          `connectSrc[${index}] must be an origin or https://*.domain, not ${JSON.stringify(value)}`,
        );
      }
      return value;
    });
  }
  if (input.iconsDir !== undefined) {
    profile.iconsDir = relativePath(source, 'iconsDir', input.iconsDir);
  }
  if (input.markSvg !== undefined) {
    const path = relativePath(source, 'markSvg', input.markSvg);
    if (!path.endsWith('.svg')) {
      throw new ProfileError(source, `markSvg must be an .svg file: ${path}`);
    }
    profile.markSvg = path;
  }

  // Neither host is derived from the platform domain: a guessed
  // `login.<domain>` breaks sign-in with a blank window, and a guessed
  // `learn.<domain>` hands <agent-ai> a host that does not resolve. Both fail
  // silently, which is worse than a build that refuses to run.
  for (const field of ['authUrl', 'lmsUrl'] as const) {
    if (profile.platformDomain && !profile[field]) {
      throw new ProfileError(
        source,
        `${field} is required when platformDomain is set — it is never derived from it`,
      );
    }
  }

  return profile;
}
