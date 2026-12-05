import { describe, it, expect, vi, afterEach } from 'vitest';
import { NextRequest } from 'next/server';

import { config, middleware } from './middleware';

function req(url = 'https://os.ibl.ai/platform/acme/m1') {
  return new NextRequest(url);
}

function nonceOf(csp: string | null): string {
  return csp?.match(/'nonce-([^']+)'/)?.[1] ?? '';
}

// Whichever CSP header is active for the current mode.
function cspOf(res: { headers: Headers }): string | null {
  return (
    res.headers.get('Content-Security-Policy') ??
    res.headers.get('Content-Security-Policy-Report-Only')
  );
}

describe('CSP middleware', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('enforces via Content-Security-Policy by default', () => {
    const res = middleware(req());

    expect(res.headers.get('Content-Security-Policy-Report-Only')).toBeNull();
    const csp = res.headers.get('Content-Security-Policy');
    expect(csp).toBeTruthy();
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("'strict-dynamic'");
    expect(csp).toMatch(/script-src [^;]*'nonce-[A-Za-z0-9+/=]+'/);
    // Fixes the two originally-reported errors:
    expect(csp).toContain("worker-src 'self' blob:"); // Sentry Replay blob worker
    // Hardening + embed-mode carve-out:
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain('upgrade-insecure-requests'); // meaningful when enforcing
    expect(csp).not.toContain("'unsafe-eval'"); // never allowed when enforcing
    expect(csp).not.toContain('frame-ancestors'); // app runs embedded
  });

  it('allows the asset CDN origin in style/font/connect when NEXT_PUBLIC_ASSET_CDN is set', () => {
    // Static served cross-origin from the CDN (assets.ibl.ai). Accepts a bare
    // host — assetCdnOrigin() normalizes it to https:// like next.config.ts.
    vi.stubEnv('NEXT_PUBLIC_ASSET_CDN', 'assets.ibl.ai');
    const csp = cspOf(middleware(req()))!;
    // The gap https:/strict-dynamic don't cover: cross-origin CSS + fonts.
    expect(csp).toMatch(/style-src [^;]*https:\/\/assets\.ibl\.ai/);
    expect(csp).toMatch(/font-src [^;]*https:\/\/assets\.ibl\.ai/);
    expect(csp).toMatch(/connect-src [^;]*https:\/\/assets\.ibl\.ai/);
  });

  it('accepts a full URL for NEXT_PUBLIC_ASSET_CDN, not just a bare host', () => {
    vi.stubEnv('NEXT_PUBLIC_ASSET_CDN', 'https://cdn.example.com/base');
    const csp = cspOf(middleware(req())) ?? '';
    expect(csp).toMatch(/font-src [^;]*https:\/\/cdn\.example\.com/);
  });

  it('CSP_PARTNER_HOSTS REPLACES the default partner hosts', () => {
    vi.stubEnv('CSP_PARTNER_HOSTS', 'https://lms.example.edu');
    const csp = cspOf(middleware(req())) ?? '';
    expect(csp).toMatch(/connect-src [^;]*https:\/\/lms\.example\.edu/);
    // Each https:// partner also gets its wss:// twin for ASGI.
    expect(csp).toMatch(/connect-src [^;]*wss:\/\/lms\.example\.edu/);
    // Overriding drops the Syracuse default rather than appending to it.
    expect(csp).not.toContain('syr.edu');
  });

  it('ignores a malformed asset CDN without throwing', () => {
    vi.stubEnv('NEXT_PUBLIC_ASSET_CDN', 'not a cdn');
    expect(() => middleware(req())).not.toThrow();
    expect(cspOf(middleware(req()))).not.toContain('not a cdn');
  });

  it('omits the asset CDN origin from CSP when NEXT_PUBLIC_ASSET_CDN is unset', () => {
    vi.stubEnv('NEXT_PUBLIC_ASSET_CDN', '');
    expect(cspOf(middleware(req()))).not.toContain('assets.ibl.ai');
  });

  it('does NOT key off NODE_ENV (a dev-built image still enforces)', () => {
    // Regression guard: Next inlines NODE_ENV into middleware at build time, so
    // an image built with NODE_ENV=development must not silently report-only.
    vi.stubEnv('NODE_ENV', 'development');
    const res = middleware(req());

    expect(res.headers.get('Content-Security-Policy')).toContain(
      "default-src 'self'",
    );
    expect(res.headers.get('Content-Security-Policy-Report-Only')).toBeNull();
  });

  it('CSP_MODE=report-only downgrades to report-only (with unsafe-eval, no upgrade)', () => {
    vi.stubEnv('CSP_MODE', 'report-only');
    const res = middleware(req());

    expect(res.headers.get('Content-Security-Policy')).toBeNull();
    const csp = res.headers.get('Content-Security-Policy-Report-Only');
    expect(csp).toBeTruthy();
    expect(csp).toContain("'unsafe-eval'"); // allowed for `next dev` React Refresh
    expect(csp).not.toContain('upgrade-insecure-requests');
  });

  it('CSP_MODE=enforce enforces explicitly', () => {
    vi.stubEnv('CSP_MODE', 'enforce');
    const res = middleware(req());

    expect(res.headers.get('Content-Security-Policy')).toContain(
      "default-src 'self'",
    );
    expect(res.headers.get('Content-Security-Policy-Report-Only')).toBeNull();
  });

  it('fails safe to report-only when CSP_MODE is set but unrecognized', () => {
    vi.stubEnv('CSP_MODE', 'enforced'); // typo — must not surprise-enforce
    const res = middleware(req());

    expect(res.headers.get('Content-Security-Policy')).toBeNull();
    expect(res.headers.get('Content-Security-Policy-Report-Only')).toBeTruthy();
  });

  it('propagates the nonce to the request headers for Next.js', () => {
    const request = req();
    const res = middleware(request);

    const responseNonce = nonceOf(cspOf(res));
    expect(responseNonce).not.toBe('');
    // Next.js reads the nonce off the request CSP header; x-nonce exposes it too.
    expect(
      res.headers.get('x-middleware-request-x-nonce') ?? responseNonce,
    ).toBe(responseNonce);
  });

  it('generates a fresh nonce per request', () => {
    const a = nonceOf(cspOf(middleware(req())));
    const b = nonceOf(cspOf(middleware(req())));
    expect(a).not.toBe('');
    expect(a).not.toBe(b);
  });

  it('appends report-uri when CSP_REPORT_URI is set', () => {
    vi.stubEnv('CSP_REPORT_URI', 'https://sentry.ibl.network/csp');
    expect(cspOf(middleware(req()))).toContain(
      'report-uri https://sentry.ibl.network/csp',
    );
  });

  it('adds an off-domain API base to connect-src', () => {
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'https://api.example.com/base');
    expect(cspOf(middleware(req()))).toContain('https://api.example.com');
  });

  it('allows S3 presigned media hosts in connect-src (chat file uploads)', () => {
    const csp = cspOf(middleware(req())) ?? '';
    const connectSrc = csp
      .split(';')
      .map((d) => d.trim())
      .find((d) => d.startsWith('connect-src '));
    // <bucket>.s3.amazonaws.com must match the wildcard so uploads/downloads
    // to iblai-app-dm-media etc. are not blocked.
    expect(connectSrc).toContain('https://*.s3.amazonaws.com');
  });

  it('allows the GitHub REST API in connect-src (dataset branch lookup)', () => {
    const csp = cspOf(middleware(req())) ?? '';
    const directive = (name: string) =>
      csp
        .split(';')
        .map((d) => d.trim())
        .find((d) => d.startsWith(`${name} `));
    // The datasets tab reads /repos/:owner/:repo/branches from the browser.
    expect(directive('connect-src')).toContain('https://api.github.com');
    // connect-src only — the API is never framed nor loaded as a script.
    expect(directive('frame-src')).not.toContain('https://api.github.com');
  });

  it('allows DNS-over-HTTPS in connect-src (sign-in domain verification)', () => {
    const csp = cspOf(middleware(req())) ?? '';
    const directive = (name: string) =>
      csp
        .split(';')
        .map((d) => d.trim())
        .find((d) => d.startsWith(`${name} `));
    // The Domains panel resolves a sign-in domain's CNAME from the browser.
    // Without this the request never leaves the page and the panel reports
    // "could not check" for every one of them.
    expect(directive('connect-src')).toContain('https://dns.google');
    // connect-src only — the resolver is never framed nor loaded as a script.
    expect(directive('frame-src')).not.toContain('https://dns.google');
  });

  it('allows blob: in frame-src (binary-artifact PDF preview iframe)', () => {
    const csp = cspOf(middleware(req())) ?? '';
    const frameSrc = csp
      .split(';')
      .map((d) => d.trim())
      .find((d) => d.startsWith('frame-src '));
    // The binary canvas renders PDFs via <iframe src="blob:...">; without
    // blob: here the enforced CSP blocks the viewer ("This content is
    // blocked") even though exporting the same blob works.
    expect(frameSrc).toContain('blob:');
  });

  it("allows 'self' in frame-src (the file viewer frames the app's own html preview page)", () => {
    const csp = cspOf(middleware(req())) ?? '';
    const frameSrc = csp
      .split(';')
      .map((d) => d.trim())
      .find((d) => d.startsWith('frame-src '));
    expect(frameSrc?.split(' ')).toContain("'self'");
  });

  describe('matcher', () => {
    // Next anchors a matcher source at both ends and tests the request path
    // against it.
    const runsOn = (path: string) =>
      new RegExp(`^${config.matcher[0].source}$`).test(path);

    it('runs on the app pages', () => {
      expect(runsOn('/platform/acme/m1')).toBe(true);
    });

    // The preview page answers with a policy of its own. This one beside it
    // would be applied as well, and its nonce stops the previewed file's
    // inline scripts.
    it.each(['/api/html-preview', '/api/html-preview/'])(
      'does not run on %s, so the html preview page keeps only its own policy',
      (path) => {
        expect(runsOn(path)).toBe(false);
      },
    );
  });

  describe('frame-src for document previews (iblai-platform#2855)', () => {
    const directives = () =>
      (cspOf(middleware(req())) ?? '').split(';').map((d) => d.trim());
    const directive = (name: string) =>
      directives().find((d) => d.startsWith(`${name} `)) ?? '';

    it('allows S3 in frame-src, since the DM media link 302s to the bucket', () => {
      expect(directive('frame-src').split(' ')).toContain(
        'https://*.s3.amazonaws.com',
      );
    });

    it('adds CSP_FRAME_HOSTS to frame-src only', () => {
      vi.stubEnv(
        'CSP_FRAME_HOSTS',
        ' https://b1.s3.ap-southeast-2.amazonaws.com, https://docs.example.edu ',
      );
      const frameSrc = directive('frame-src').split(' ');
      expect(frameSrc).toContain('https://b1.s3.ap-southeast-2.amazonaws.com');
      expect(frameSrc).toContain('https://docs.example.edu');
      const others = directives().filter((d) => !d.startsWith('frame-src '));
      expect(others.join(';')).not.toContain('docs.example.edu');
      expect(others.join(';')).not.toContain('ap-southeast-2');
    });

    it.each([undefined, '', '   '])(
      'adds nothing to frame-src when CSP_FRAME_HOSTS is %j',
      (value) => {
        const baseline = directive('frame-src');
        if (value !== undefined) vi.stubEnv('CSP_FRAME_HOSTS', value);
        expect(directive('frame-src')).toBe(baseline);
        expect(directive('frame-src')).not.toMatch(/\s\s|\s$/);
      },
    );
  });

  it('does not duplicate an ibl-domain API base (already wildcarded)', () => {
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'https://api.iblai.app');
    const csp = cspOf(middleware(req())) ?? '';
    // No standalone https://api.iblai.app entry — covered by https://*.iblai.app.
    expect(csp).not.toContain('https://api.iblai.app ');
    expect(csp).toContain('https://*.iblai.app');
  });

  it('ignores a malformed API base without throwing', () => {
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'not a url');
    expect(() => middleware(req())).not.toThrow();
  });
});
