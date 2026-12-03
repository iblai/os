import { describe, expect, it } from 'vitest';
import manifest from '../../public/manifest.json';
import enMessages from '../../public/_locales/en/messages.json';
import esMessages from '../../public/_locales/es/messages.json';
import frMessages from '../../public/_locales/fr/messages.json';
import zhMessages from '../../public/_locales/zh_CN/messages.json';
import {
  type BrandProfile,
  coveredBy,
  cspFor,
  DEFAULT_MENTOR_URL,
  derivedApiBases,
  hostPermissionsFor,
  messagesFor,
  parseProfile,
  resolveBrand,
} from '../brand';

const SHIPPED_CSP = manifest.content_security_policy.extension_pages;

/** A client who owns only the frontend: the whole profile is one key. */
const FRONTEND_ONLY: BrandProfile = { mentorUrl: 'https://os.acme.com' };

/** A client who owns the platform too, on a single self-hosted host. */
const OWN_PLATFORM: BrandProfile = {
  mentorUrl: 'https://assistant.acme.com',
  name: 'Acme Assistant',
  platformDomain: 'acme.com',
  authUrl: 'https://login.acme.com',
  lmsUrl: 'https://learn.acme.com',
  apiBases: ['https://platform.acme.com/dm'],
  completionsBase: 'https://platform.acme.com',
};

describe('the ibl.ai build', () => {
  // A build with no profile and no .env.local is the release build — this is
  // what CI ships, and none of it may change when profiles are added.
  it('resolves to the hosts the extension has always shipped', () => {
    expect(resolveBrand(null)).toEqual({
      mentorUrl: DEFAULT_MENTOR_URL,
      name: 'ibl.ai',
      description: {},
      platformDomain: 'iblai.app',
      authUrl: 'https://login.iblai.app',
      lmsUrl: 'https://learn.iblai.app',
      apiBases: [
        'https://base.manager.iblai.app',
        'https://api.iblai.app/dm',
        'https://asgi.data.iblai.app',
      ],
      completionsBase: 'https://asgi.data.iblai.app',
      platformSrc: ['https://*.iblai.app', 'https://*.ibl.ai'],
      extraConnectSrc: [],
      markPath: null,
    });
  });

  // The generated policy and the template in public/manifest.json are pinned to
  // each other in both directions: the build overwrites the template with this
  // function's output, so a drift between them is a silent change to what the
  // released extension allows.
  it('generates exactly the policy public/manifest.json declares', () => {
    expect(cspFor(resolveBrand(null))).toBe(SHIPPED_CSP);
  });

  it('generates exactly the host permissions the manifest declares', () => {
    expect(hostPermissionsFor(resolveBrand(null))).toEqual(
      manifest.host_permissions,
    );
  });

  // The dev loop: `.env.local` retargets the iframe and the policy that frames
  // it, and nothing else.
  it('takes VITE_MENTOR_URL when there is no profile', () => {
    const brand = resolveBrand(null, {
      VITE_MENTOR_URL: 'http://localhost:3000',
    });
    expect(brand.mentorUrl).toBe('http://localhost:3000');
    expect(cspFor(brand)).toContain('frame-src http://localhost:3000 https://');
    expect(brand.apiBases).toEqual(resolveBrand(null).apiBases);
  });

  // A profile build must be wholly determined by its file, or a stray
  // .env.local on the machine running a client's release retargets it.
  it('ignores the environment once a profile is given', () => {
    const brand = resolveBrand(FRONTEND_ONLY, {
      VITE_MENTOR_URL: 'http://localhost:3000',
    });
    expect(brand.mentorUrl).toBe('https://os.acme.com');
  });

  it('leaves every locale alone', () => {
    expect(messagesFor(enMessages, resolveBrand(null), 'en')).toBe(enMessages);
  });
});

describe('a client who owns only the frontend', () => {
  const brand = resolveBrand(FRONTEND_ONLY);

  it('frames its own app and keeps every ibl.ai host', () => {
    expect(brand.mentorUrl).toBe('https://os.acme.com');
    expect(brand.authUrl).toBe('https://login.iblai.app');
    expect(brand.lmsUrl).toBe('https://learn.iblai.app');
    expect(brand.apiBases).toEqual(resolveBrand(null).apiBases);
    expect(brand.platformSrc).toEqual(resolveBrand(null).platformSrc);
  });

  // The one thing that used to need a hand-edit of public/manifest.json.
  it('allows its own origin in frame-src and child-src', () => {
    const csp = cspFor(brand);
    expect(csp).toContain(
      'frame-src https://os.acme.com https://*.iblai.app https://*.ibl.ai',
    );
    expect(csp).toContain(
      'child-src https://os.acme.com https://*.iblai.app https://*.ibl.ai',
    );
  });

  // Nothing else is theirs, so connect-src must not grow: the panel still talks
  // to ibl.ai's platform, which the wildcards already cover.
  it('adds nothing to connect-src', () => {
    expect(brand.extraConnectSrc).toEqual([]);
    expect(cspFor(brand)).toContain(
      "connect-src 'self' https://*.iblai.app https://*.ibl.ai;",
    );
  });
});

describe('a client who owns the whole platform', () => {
  const brand = resolveBrand(OWN_PLATFORM);

  it('uses their own hosts and none of the ibl.ai ones', () => {
    expect(brand.authUrl).toBe('https://login.acme.com');
    expect(brand.apiBases).toEqual(['https://platform.acme.com/dm']);
    expect(brand.completionsBase).toBe('https://platform.acme.com');
    expect(brand.platformSrc).toEqual(['https://*.acme.com']);
    expect(JSON.stringify(brand)).not.toContain('iblai.app');
    expect(JSON.stringify(brand)).not.toContain('ibl.ai');
  });

  // Neither the LMS host nor the sign-in host is derived from the domain.
  it('uses the lms host the profile names', () => {
    expect(brand.lmsUrl).toBe('https://learn.acme.com');
  });

  // The fallback is ibl.ai's own host, so a client build must never reach it.
  it('refuses a platform domain with no lms or sign-in host', () => {
    for (const field of ['authUrl', 'lmsUrl'] as const) {
      const { [field]: _dropped, ...rest } = OWN_PLATFORM;
      expect(() => resolveBrand(rest)).toThrow(
        new RegExp(`${field} is required when platformDomain is set`),
      );
    }
  });

  // Naming apiBases says the ibl.ai spelling does not hold, so the streaming
  // host cannot be guessed from the domain either — Cowork would fail at the
  // first agent step, with the wildcard hiding the host from connect-src.
  it('requires completionsBase once apiBases is named', () => {
    expect(() =>
      resolveBrand({
        mentorUrl: 'https://os.acme.com',
        platformDomain: 'acme.com',
        authUrl: 'https://login.acme.com',
        lmsUrl: 'https://learn.acme.com',
        apiBases: ['https://platform.acme.com/dm'],
      }),
    ).toThrow(/completionsBase is required when apiBases is set/);
  });

  // The three-host spelling is an ibl.ai naming convention, not a platform
  // guarantee: a self-hosted deployment is often one host, and deriving three
  // would strand it on 404s.
  it('derives three hosts only when the profile names none', () => {
    const derived = resolveBrand({
      mentorUrl: 'https://assistant.acme.com',
      platformDomain: 'acme.com',
      authUrl: 'https://login.acme.com',
      lmsUrl: 'https://learn.acme.com',
    });
    expect(derived.apiBases).toEqual(derivedApiBases('acme.com'));
    expect(derived.completionsBase).toBe('https://asgi.data.acme.com');
  });

  // A host the wildcard does not cover has to reach connect-src by itself, or
  // every request the panel makes is blocked by its own policy.
  it('allows a host the platform wildcard does not cover', () => {
    const elsewhere = resolveBrand({
      ...OWN_PLATFORM,
      authUrl: 'https://acme-login.example.net',
      apiBases: ['https://dm.acme.io/dm'],
    });
    expect(elsewhere.extraConnectSrc).toEqual([
      'https://acme-login.example.net',
      'https://dm.acme.io',
    ]);
    expect(cspFor(elsewhere)).toContain(
      "connect-src 'self' https://*.acme.com https://acme-login.example.net https://dm.acme.io;",
    );
  });

  // <agent-ai> runs in the extension page and fetches the LMS host, so a
  // profile whose LMS no wildcard covers would ship a panel its own policy
  // blocks.
  it('allows an lms host the platform wildcard does not cover', () => {
    const brand = resolveBrand({
      ...OWN_PLATFORM,
      lmsUrl: 'https://learn.acme-academy.net',
    });
    expect(brand.extraConnectSrc).toContain('https://learn.acme-academy.net');
    expect(cspFor(brand)).toContain('https://learn.acme-academy.net');
  });

  it('lists its own hosts in host_permissions, keeping the tab wildcards', () => {
    expect(hostPermissionsFor(brand)).toEqual([
      'https://*.acme.com/*',
      'http://*/*',
      'https://*/*',
    ]);
  });

  // Chrome refuses to load an extension whose host permission carries a port,
  // and a port is exactly what a CSP source may need.
  it('drops a port from the host permissions it derives', () => {
    const brand = resolveBrand({
      ...OWN_PLATFORM,
      connectSrc: ['https://*.acme.com:8443', 'https://*.acme.com'],
    });
    expect(hostPermissionsFor(brand)).toEqual([
      'https://*.acme.com/*',
      'http://*/*',
      'https://*/*',
    ]);
    expect(cspFor(brand)).toContain('https://*.acme.com:8443');
  });

  it('takes an explicit connectSrc over the derived one', () => {
    const brand = resolveBrand({
      ...OWN_PLATFORM,
      connectSrc: ['https://*.acme.com', 'https://*.acme-cdn.net'],
    });
    expect(brand.platformSrc).toEqual([
      'https://*.acme.com',
      'https://*.acme-cdn.net',
    ]);
  });
});

describe('coveredBy', () => {
  it('matches an origin through a host wildcard, at any depth', () => {
    expect(coveredBy('https://api.acme.com', ['https://*.acme.com'])).toBe(
      true,
    );
    expect(coveredBy('https://a.b.acme.com', ['https://*.acme.com'])).toBe(
      true,
    );
    expect(coveredBy('https://api.acme.com', ['https://api.acme.com'])).toBe(
      true,
    );
  });

  // A source with no port covers the scheme's default port only, so a host on
  // another port has to reach connect-src by itself.
  it('does not match an explicit port the source does not name', () => {
    expect(coveredBy('https://dm.acme.com:8443', ['https://*.acme.com'])).toBe(
      false,
    );
    expect(
      coveredBy('https://dm.acme.com:8443', ['https://*.acme.com:8443']),
    ).toBe(true);
  });

  // A CSP host wildcard matches one or more leading labels, never the bare
  // domain, and never across schemes.
  it('does not match the bare domain or another scheme', () => {
    expect(coveredBy('https://acme.com', ['https://*.acme.com'])).toBe(false);
    expect(coveredBy('http://api.acme.com', ['https://*.acme.com'])).toBe(
      false,
    );
    expect(coveredBy('https://api.other.com', ['https://*.acme.com'])).toBe(
      false,
    );
    expect(coveredBy('https://api.acme.com', ["'self'"])).toBe(false);
  });
});

describe('the brand name in every locale', () => {
  // Substituting into the shipped string is what makes a one-key profile ship
  // in all four languages without asking a client for translations.
  it.each([
    ['en', enMessages, 'Open Acme Assistant'],
    ['es', esMessages, 'Abrir Acme Assistant'],
    ['fr', frMessages, 'Ouvrir Acme Assistant'],
    ['zh_CN', zhMessages, '打开 Acme Assistant'],
  ])('replaces ibl.ai in %s', (locale, base, actionTitle) => {
    const next = messagesFor(base, resolveBrand(OWN_PLATFORM), locale);
    expect(next.appName.message).toBe('Acme Assistant');
    expect(next.actionTitle.message).toBe(actionTitle);
    expect(next.appDescription.message).toContain('Acme Assistant');
    expect(next.appDescription.message).not.toContain('ibl.ai');
  });

  // Painted on every driven tab, so it is the most visible name of all.
  it('replaces ibl.ai in the on-page label too', () => {
    const next = messagesFor(enMessages, resolveBrand(OWN_PLATFORM), 'en');
    expect(next.hudLabel.message).toContain('Acme Assistant');
    expect(next.hudLabel.message).not.toContain('ibl.ai');
  });

  it('leaves every other message untouched', () => {
    const next = messagesFor(enMessages, resolveBrand(OWN_PLATFORM), 'en');
    expect(next.actionClick).toEqual(enMessages.actionClick);
    expect(Object.keys(next)).toEqual(Object.keys(enMessages));
  });

  it('takes one description for every locale', () => {
    const brand = resolveBrand({
      ...FRONTEND_ONLY,
      description: 'The Acme assistant, in your browser.',
    });
    for (const [locale, base] of [
      ['en', enMessages],
      ['zh_CN', zhMessages],
    ] as const) {
      expect(messagesFor(base, brand, locale).appDescription.message).toBe(
        'The Acme assistant, in your browser.',
      );
    }
  });

  it('takes a per-locale description where one is given', () => {
    const brand = resolveBrand({
      ...FRONTEND_ONLY,
      description: { fr: 'L’assistant Acme.' },
    });
    expect(messagesFor(frMessages, brand, 'fr').appDescription.message).toBe(
      'L’assistant Acme.',
    );
    // A locale the map does not name keeps the shipped sentence.
    expect(messagesFor(enMessages, brand, 'en').appDescription.message).toBe(
      enMessages.appDescription.message,
    );
  });

  // Chrome's limit applies to what it finally reads, and the French sentence is
  // already 130 of 132 — so any name longer than "ibl.ai" overflows it. The
  // short form is the same sentence's first clause and leaves room for a name.
  it('falls back to the short form when the long one would overflow', () => {
    const brand = resolveBrand({ ...FRONTEND_ONLY, name: 'Acme Assistant' });
    const fr = messagesFor(frMessages, brand, 'fr').appDescription.message;

    expect(fr).toBe(
      'Discutez avec vos agents Acme Assistant depuis un panneau latéral de Chrome.',
    );
    expect(fr.length).toBeLessThanOrEqual(132);
  });

  it('keeps the full sentence when the name still fits', () => {
    const brand = resolveBrand({ ...FRONTEND_ONLY, name: 'ibl' });
    expect(messagesFor(frMessages, brand, 'fr').appDescription.message).toBe(
      frMessages.appDescription.message.split('ibl.ai').join('ibl'),
    );
  });

  // Even the short form runs out at Chrome's own 75-character name limit, and a
  // silent truncation would be worse than a build that says what to do.
  it('refuses a name that overflows even the short form', () => {
    const brand = resolveBrand({ ...FRONTEND_ONLY, name: 'A'.repeat(75) });
    expect(() => messagesFor(frMessages, brand, 'fr')).toThrow(
      /fr: the description is \d+ characters .* Chrome allows 132/,
    );
  });

  it('accepts the same long name when the profile sets a description', () => {
    const brand = resolveBrand({
      ...FRONTEND_ONLY,
      name: 'A'.repeat(40),
      description: 'Short enough.',
    });
    expect(messagesFor(frMessages, brand, 'fr').appDescription.message).toBe(
      'Short enough.',
    );
  });

  it('skips a locale missing one of the branded keys', () => {
    const next = messagesFor(
      { appName: { message: 'ibl.ai' } },
      resolveBrand(OWN_PLATFORM),
      'en',
    );
    expect(next).toEqual({ appName: { message: 'Acme Assistant' } });
  });
});

describe('a replacement mark', () => {
  it('is copied to a fixed path beside the panel', () => {
    expect(
      resolveBrand({ ...FRONTEND_ONLY, markSvg: 'acme/mark.svg' }).markPath,
    ).toBe('brand-mark.svg');
  });
});

describe('parseProfile', () => {
  const read = (raw: unknown) => parseProfile(raw, 'brands/acme.json');

  it('accepts the smallest useful profile', () => {
    expect(read({ mentorUrl: 'https://os.acme.com' })).toEqual(FRONTEND_ONLY);
  });

  it('accepts a whole-platform profile', () => {
    expect(read(OWN_PLATFORM)).toEqual(OWN_PLATFORM);
  });

  it('accepts every optional key', () => {
    const full = {
      ...OWN_PLATFORM,
      description: { en: 'An assistant.' },
      lmsUrl: 'https://learn.acme.com',
      connectSrc: ['https://*.acme.com'],
      iconsDir: 'acme/icons',
      markSvg: 'acme/mark.svg',
    };
    expect(read(full)).toEqual(full);
  });

  it('names the file and the field it rejected', () => {
    expect(() => read({})).toThrow(/brands\/acme\.json: mentorUrl/);
  });

  // A typo'd key would otherwise be ignored and the build would quietly point
  // at ibl.ai — the one failure a client could ship without noticing.
  it('refuses an unknown key', () => {
    expect(() =>
      read({ mentorUrl: 'https://os.acme.com', platformdomain: 'acme.com' }),
    ).toThrow(/unknown key "platformdomain"/);
  });

  it('refuses a URL with no scheme, and a non-http one', () => {
    expect(() => read({ mentorUrl: 'os.acme.com' })).toThrow(
      /include the scheme/,
    );
    expect(() => read({ mentorUrl: 'ftp://os.acme.com' })).toThrow(
      /must be http\(s\)/,
    );
  });

  // http is the local dev loop and nothing else: a client build on plain http
  // would put the session in the clear.
  it('allows http only on localhost', () => {
    expect(read({ mentorUrl: 'http://localhost:3000' }).mentorUrl).toBe(
      'http://localhost:3000',
    );
    expect(() => read({ mentorUrl: 'http://os.acme.com' })).toThrow(
      /must be https outside localhost/,
    );
  });

  // Guessing `login.<domain>` breaks sign-in with a blank window, which is
  // worse than a build that refuses to run.
  it('requires authUrl alongside platformDomain', () => {
    expect(() =>
      read({ mentorUrl: 'https://os.acme.com', platformDomain: 'acme.com' }),
    ).toThrow(/authUrl is required when platformDomain is set/);
  });

  // Guessing learn.<domain> hands <agent-ai> a host that does not resolve —
  // the same silent failure authUrl is refused for.
  it('requires lmsUrl alongside platformDomain too', () => {
    expect(() =>
      read({
        mentorUrl: 'https://os.acme.com',
        platformDomain: 'acme.com',
        authUrl: 'https://login.acme.com',
      }),
    ).toThrow(/lmsUrl is required when platformDomain is set/);
  });

  // A locale the extension does not ship is dropped and ibl.ai's sentence goes
  // out in its place.
  it('refuses a description keyed by a locale that does not ship', () => {
    expect(() =>
      read({
        mentorUrl: 'https://os.acme.com',
        description: { 'en-US': 'Hello.' },
      }),
    ).toThrow(/description has no locale "en-US"/);
    expect(() =>
      read({
        mentorUrl: 'https://os.acme.com',
        description: { en: 'Hello.', '*': 'Fallback.' },
      }),
    ).not.toThrow();
  });

  it('refuses a platformDomain that is a URL', () => {
    expect(() =>
      read({
        mentorUrl: 'https://os.acme.com',
        platformDomain: 'https://acme.com',
        authUrl: 'https://login.acme.com',
        lmsUrl: 'https://learn.acme.com',
      }),
    ).toThrow(/must be a bare domain/);
    expect(() =>
      read({
        mentorUrl: 'https://os.acme.com',
        platformDomain: 'acme',
        authUrl: 'https://login.acme.com',
        lmsUrl: 'https://learn.acme.com',
      }),
    ).toThrow(/must be a bare domain/);
  });

  it('refuses what Chrome would reject at upload', () => {
    expect(() =>
      read({ mentorUrl: 'https://os.acme.com', name: 'A'.repeat(76) }),
    ).toThrow(/Chrome allows 75/);
    expect(() =>
      read({ mentorUrl: 'https://os.acme.com', description: 'A'.repeat(133) }),
    ).toThrow(/Chrome allows 132/);
  });

  it('refuses an empty or mistyped value', () => {
    expect(() => read({ mentorUrl: 'https://os.acme.com', name: '' })).toThrow(
      /name must be a non-empty string/,
    );
    expect(() =>
      read({ mentorUrl: 'https://os.acme.com', description: 7 }),
    ).toThrow(/description must be a string or a map/);
    expect(() =>
      read({ mentorUrl: 'https://os.acme.com', description: ['x'] }),
    ).toThrow(/description must be a string or a map/);
    expect(() =>
      read({ mentorUrl: 'https://os.acme.com', description: { en: 7 } }),
    ).toThrow(/description\.en/);
    expect(() => read({ mentorUrl: 7 })).toThrow(/mentorUrl must be a URL/);
  });

  it('refuses an empty host list', () => {
    expect(() =>
      read({ mentorUrl: 'https://os.acme.com', apiBases: [] }),
    ).toThrow(/apiBases must be a non-empty array/);
    expect(() =>
      read({ mentorUrl: 'https://os.acme.com', apiBases: ['nope'] }),
    ).toThrow(/apiBases\[0\]/);
    expect(() =>
      read({ mentorUrl: 'https://os.acme.com', connectSrc: [] }),
    ).toThrow(/connectSrc must be a non-empty array/);
  });

  it('refuses a connectSrc entry that is not a CSP source', () => {
    expect(() =>
      read({
        mentorUrl: 'https://os.acme.com',
        connectSrc: ['https://acme.com/dm'],
      }),
    ).toThrow(/connectSrc\[0\] must be an origin or https:\/\/\*\.domain/);
    expect(() =>
      read({ mentorUrl: 'https://os.acme.com', connectSrc: ['*'] }),
    ).toThrow(/connectSrc\[0\]/);
    expect(() =>
      read({
        mentorUrl: 'https://os.acme.com',
        connectSrc: ['https://*.acme.com'],
      }),
    ).not.toThrow();
  });

  // An absolute path builds on the machine that wrote the profile and nowhere
  // else, which is the opposite of what a committed profile is for.
  // The build adds the wildcard and the scheme; `*.acme.com` would become
  // https://*.*.acme.com in the policy and the host permissions.
  it('refuses a platformDomain that already carries a wildcard', () => {
    for (const domain of ['*.acme.com', '.acme.com']) {
      expect(() =>
        read({
          mentorUrl: 'https://os.acme.com',
          platformDomain: domain,
          authUrl: 'https://login.acme.com',
          lmsUrl: 'https://learn.acme.com',
        }),
      ).toThrow(/must be a bare domain/);
    }
  });

  // Every host is joined to a path somewhere, so a trailing slash would show up
  // as `https://os.acme.com//sso-login-complete`.
  it('drops a trailing slash, keeping any real path', () => {
    const profile = read({
      mentorUrl: 'https://os.acme.com/',
      platformDomain: 'acme.com',
      authUrl: 'https://login.acme.com//',
      lmsUrl: 'https://learn.acme.com/',
      apiBases: ['https://platform.acme.com/dm/'],
    });
    expect(profile.mentorUrl).toBe('https://os.acme.com');
    expect(profile.authUrl).toBe('https://login.acme.com');
    expect(profile.lmsUrl).toBe('https://learn.acme.com');
    expect(profile.apiBases).toEqual(['https://platform.acme.com/dm']);
  });

  // The checks run on the trimmed value; returning the untrimmed one put the
  // space into the iframe src, which frames nothing and errors nowhere.
  it('returns values trimmed, not just validates them trimmed', () => {
    const profile = read({
      mentorUrl: ' https://os.acme.com ',
      name: ' Acme Assistant ',
    });
    expect(profile.mentorUrl).toBe('https://os.acme.com');
    expect(profile.name).toBe('Acme Assistant');
  });

  it('refuses an absolute asset path', () => {
    expect(() =>
      read({ mentorUrl: 'https://os.acme.com', iconsDir: '/etc/icons' }),
    ).toThrow(/not an absolute one/);
    expect(() =>
      read({ mentorUrl: 'https://os.acme.com', markSvg: 'C:\\logo.svg' }),
    ).toThrow(/not an absolute one/);
  });

  // Resolved against the profile's own directory, so a profile in profiles/
  // with its icons in assets/ is an ordinary layout.
  it("accepts a path that climbs out of the profile's directory", () => {
    expect(
      read({ mentorUrl: 'https://os.acme.com', iconsDir: '../assets/icons' })
        .iconsDir,
    ).toBe('../assets/icons');
  });

  it('refuses a mark that is not an svg', () => {
    expect(() =>
      read({ mentorUrl: 'https://os.acme.com', markSvg: 'acme/mark.png' }),
    ).toThrow(/markSvg must be an \.svg/);
  });

  it('refuses anything that is not a JSON object', () => {
    for (const raw of [null, [], 'acme', 7]) {
      expect(() => read(raw)).toThrow(/a profile must be a JSON object/);
    }
  });
});
