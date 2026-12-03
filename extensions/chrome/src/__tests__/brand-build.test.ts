import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  brandAssets,
  brandDefine,
  loadBrand,
  profilePath,
} from '../../brand-build';
import { cspFor, resolveBrand } from '../brand';

const TEMPLATE_CSP =
  "script-src 'self'; connect-src 'self' https://*.iblai.app; " +
  'frame-src https://os.ibl.ai';

const MESSAGES = {
  appName: { message: 'ibl.ai' },
  appDescription: { message: 'Chat with your ibl.ai agents.' },
  actionTitle: { message: 'Open ibl.ai' },
  actionClick: { message: 'Click' },
};

let dir: string;

/** A stand-in for the tree the panel build leaves behind before `writeBundle`. */
function scaffold(): void {
  mkdirSync(join(dir, 'dist', 'icons'), { recursive: true });
  mkdirSync(join(dir, 'dist', '_locales', 'en'), { recursive: true });
  mkdirSync(join(dir, 'dist', '_locales', 'fr'), { recursive: true });
  mkdirSync(join(dir, 'brands', 'acme', 'icons'), { recursive: true });
  writeFileSync(
    join(dir, 'dist', 'manifest.json'),
    JSON.stringify({
      content_security_policy: { extension_pages: TEMPLATE_CSP },
      host_permissions: ['https://*.iblai.app/*'],
    }),
  );
  for (const locale of ['en', 'fr']) {
    writeFileSync(
      join(dir, 'dist', '_locales', locale, 'messages.json'),
      JSON.stringify(MESSAGES),
    );
  }
  for (const icon of ['icon-32.png', 'icon-128.png']) {
    writeFileSync(join(dir, 'brands', 'acme', 'icons', icon), `acme-${icon}`);
    writeFileSync(join(dir, 'dist', 'icons', icon), `iblai-${icon}`);
  }
  writeFileSync(join(dir, 'brands', 'acme', 'mark.svg'), '<svg/>');
}

function writeProfile(name: string, profile: unknown): void {
  mkdirSync(join(dir, 'brands'), { recursive: true });
  writeFileSync(join(dir, 'brands', `${name}.json`), JSON.stringify(profile));
}

/** The one chunk the assertion looks through, carrying whatever `define` put there. */
const bundleWith = (code: string) => ({
  'panel.js': { type: 'chunk', code },
  'panel.css': { type: 'asset' },
});

function run(
  brand: ReturnType<typeof loadBrand>,
  bundle: Record<string, { type: string; code?: string }> = bundleWith(
    brand.resolved.mentorUrl,
  ),
  options: { assets?: boolean } = {},
): void {
  const plugin = brandAssets(brand, dir, options);
  const hook = plugin.writeBundle as (
    o: unknown,
    b: Record<string, { type: string; code?: string }>,
  ) => void;
  hook({}, bundle);
}

const manifest = () =>
  JSON.parse(readFileSync(join(dir, 'dist', 'manifest.json'), 'utf8'));
const messages = (locale: string) =>
  JSON.parse(
    readFileSync(
      join(dir, 'dist', '_locales', locale, 'messages.json'),
      'utf8',
    ),
  );
const icon = (name: string) =>
  readFileSync(join(dir, 'dist', 'icons', name), 'utf8');

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'ibl-brand-'));
  scaffold();
});

afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('profilePath', () => {
  it("reads this package's brands/<key>.json for a bare key", () => {
    expect(profilePath('/pkg', 'acme', '/work')).toBe('/pkg/brands/acme.json');
  });

  // Installed from npm this package sits under node_modules, where a customer
  // has no profile and could not put one — so a path is theirs, not ours.
  it('resolves a path against the caller, not the package', () => {
    expect(profilePath('/pkg', './acme.json', '/work')).toBe('/work/acme.json');
    expect(profilePath('/pkg', 'cfg/acme.json', '/work')).toBe(
      '/work/cfg/acme.json',
    );
    expect(profilePath('/pkg', '/abs/acme.json', '/work')).toBe(
      '/abs/acme.json',
    );
  });
});

describe('loadBrand', () => {
  // No IBL_BRAND is the ibl.ai build, which is what CI publishes.
  it('resolves the ibl.ai build when nothing names a profile', () => {
    for (const env of [{}, { IBL_BRAND: '' }, { IBL_BRAND: '  ' }]) {
      const brand = loadBrand(dir, env);
      expect(brand.profile).toBeNull();
      expect(brand.source).toBeNull();
      expect(brand.resolved).toEqual(resolveBrand(null));
    }
  });

  it('takes VITE_MENTOR_URL only when there is no profile', () => {
    expect(
      loadBrand(dir, { VITE_MENTOR_URL: 'http://localhost:3000' }).resolved
        .mentorUrl,
    ).toBe('http://localhost:3000');

    writeProfile('acme', { mentorUrl: 'https://os.acme.com' });
    expect(
      loadBrand(dir, {
        IBL_BRAND: 'acme',
        VITE_MENTOR_URL: 'http://localhost:3000',
      }).resolved.mentorUrl,
    ).toBe('https://os.acme.com');
  });

  it('reads and resolves a profile', () => {
    writeProfile('acme', { mentorUrl: 'https://os.acme.com', name: 'Acme' });
    const brand = loadBrand(dir, { IBL_BRAND: 'acme' }, dir);
    expect(brand.profile).toEqual({
      mentorUrl: 'https://os.acme.com',
      name: 'Acme',
    });
    expect(brand.source).toBe(join(dir, 'brands', 'acme.json'));
    expect(brand.resolved.name).toBe('Acme');
  });

  it('says where it looked when there is no such profile', () => {
    expect(() => loadBrand(dir, { IBL_BRAND: 'nope' }, dir)).toThrow(
      /IBL_BRAND=nope: no profile at .*brands\/nope\.json/,
    );
  });

  it('names the file when it is not JSON', () => {
    mkdirSync(join(dir, 'brands'), { recursive: true });
    writeFileSync(join(dir, 'brands', 'bad.json'), '{ mentorUrl: }');
    expect(() => loadBrand(dir, { IBL_BRAND: 'bad' })).toThrow(
      /brands\/bad\.json: not valid JSON/,
    );
  });

  it('passes the file through validation', () => {
    writeProfile('bad', { mentorUrl: 'https://os.acme.com', nope: 1 });
    expect(() => loadBrand(dir, { IBL_BRAND: 'bad' })).toThrow(/unknown key/);
  });
});

describe('brandDefine', () => {
  // `define` substitutes source TEXT, so the value has to be an expression.
  it('compiles the resolved brand in as a literal', () => {
    const define = brandDefine(resolveBrand(null));
    expect(JSON.parse(define.__IBL_BRAND__)).toEqual(resolveBrand(null));
  });
});

describe('brandAssets, for the ibl.ai build', () => {
  it('writes the generated policy and host permissions over the template', () => {
    run(loadBrand(dir, {}));
    expect(manifest().content_security_policy.extension_pages).toBe(
      cspFor(resolveBrand(null)),
    );
    expect(manifest().host_permissions).toEqual([
      'https://*.iblai.app/*',
      'https://*.ibl.ai/*',
      'http://*/*',
      'https://*/*',
    ]);
  });

  it('leaves every locale and icon alone', () => {
    run(loadBrand(dir, {}));
    expect(messages('en')).toEqual(MESSAGES);
    expect(messages('fr')).toEqual(MESSAGES);
    expect(icon('icon-32.png')).toBe('iblai-icon-32.png');
  });

  // The ibl.ai host is a literal in brand.ts, so finding it would prove
  // nothing about `define` — the check is for profile builds only.
  it('does not check the bundle', () => {
    expect(() => run(loadBrand(dir, {}), bundleWith(''))).not.toThrow();
  });
});

describe('brandAssets, for a client build', () => {
  const profile = {
    mentorUrl: 'https://assistant.acme.com',
    name: 'Acme Assistant',
    platformDomain: 'acme.com',
    authUrl: 'https://login.acme.com',
    lmsUrl: 'https://learn.acme.com',
    iconsDir: 'acme/icons',
    markSvg: 'acme/mark.svg',
  };

  beforeEach(() => writeProfile('acme', profile));

  const brand = () => loadBrand(dir, { IBL_BRAND: 'acme' });

  it('writes their hosts into the manifest', () => {
    run(brand());
    const csp = manifest().content_security_policy.extension_pages;
    expect(csp).toContain('frame-src https://assistant.acme.com');
    expect(csp).not.toContain('iblai.app');
    expect(manifest().host_permissions).toEqual([
      'https://*.acme.com/*',
      'http://*/*',
      'https://*/*',
    ]);
  });

  it('writes their name into every locale', () => {
    run(brand());
    for (const locale of ['en', 'fr']) {
      expect(messages(locale).appName.message).toBe('Acme Assistant');
      expect(messages(locale).actionTitle.message).toBe('Open Acme Assistant');
      expect(messages(locale).actionClick).toEqual({ message: 'Click' });
    }
  });

  it('copies their icons and their mark', () => {
    run(brand());
    expect(icon('icon-32.png')).toBe('acme-icon-32.png');
    expect(icon('icon-128.png')).toBe('acme-icon-128.png');
    expect(readFileSync(join(dir, 'dist', 'brand-mark.svg'), 'utf8')).toBe(
      '<svg/>',
    );
  });

  // The service worker's build shares dist/ with the panel's and must not
  // rewrite the same files a second time — but it does still carry the define,
  // so the bundle check runs for it too.
  it('rewrites nothing when it is the worker build', () => {
    run(brand(), bundleWith('https://assistant.acme.com'), { assets: false });
    expect(manifest().content_security_policy.extension_pages).toBe(
      TEMPLATE_CSP,
    );
    expect(messages('en')).toEqual(MESSAGES);
    expect(icon('icon-32.png')).toBe('iblai-icon-32.png');
  });

  // A `define` that stopped matching would ship a manifest naming the client's
  // host and code still calling ibl.ai — working well enough to publish.
  it('fails when the resolved host is not in the built code', () => {
    expect(() => run(brand(), bundleWith('https://os.ibl.ai'))).toThrow(
      /https:\/\/assistant\.acme\.com is not in the built code/,
    );
  });

  it('refuses an iconsDir missing one of the two icons', () => {
    rmSync(join(dir, 'brands', 'acme', 'icons', 'icon-128.png'));
    expect(() => run(brand())).toThrow(/iconsDir has no icon-128\.png/);
  });

  it('says so when the manifest has no policy to replace', () => {
    writeFileSync(join(dir, 'dist', 'manifest.json'), JSON.stringify({}));
    expect(() => run(brand())).toThrow(
      /no content_security_policy\.extension_pages to replace/,
    );
  });

  it('skips a locale directory with no messages file', () => {
    mkdirSync(join(dir, 'dist', '_locales', 'de'), { recursive: true });
    expect(() => run(brand())).not.toThrow();
    expect(messages('en').appName.message).toBe('Acme Assistant');
  });

  it('skips the locales altogether when there are none', () => {
    rmSync(join(dir, 'dist', '_locales'), { recursive: true });
    expect(() => run(brand())).not.toThrow();
  });

  it('copies nothing when the profile names no assets', () => {
    writeProfile('plain', { mentorUrl: 'https://os.acme.com' });
    run(loadBrand(dir, { IBL_BRAND: 'plain' }));
    expect(icon('icon-32.png')).toBe('iblai-icon-32.png');
  });
});
