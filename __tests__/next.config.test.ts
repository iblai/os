import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock Sentry
vi.mock('@sentry/nextjs', () => ({
  withSentryConfig: vi.fn((config) => config),
}));

// Mock the next-intl plugin as a passthrough so these tests assert the base
// Next.js config (basePath/webpack/output) without next-intl's wrapping.
vi.mock('next-intl/plugin', () => ({
  default: () => (config: unknown) => config,
}));

describe('next.config', () => {
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    vi.clearAllMocks();
    originalEnv = { ...process.env };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('should export standalone output configuration', async () => {
    vi.resetModules();
    const config = (await import('../next.config')).default;

    expect(config.output).toBe('standalone');
  });

  it('should use default basePath when NEXT_PUBLIC_BASE_PATH is not set', async () => {
    delete process.env.NEXT_PUBLIC_BASE_PATH;

    vi.resetModules();
    const config = (await import('../next.config')).default;

    expect(config.basePath).toBe('');
  });

  it('should use custom basePath when NEXT_PUBLIC_BASE_PATH is set', async () => {
    process.env.NEXT_PUBLIC_BASE_PATH = '/custom-path';

    vi.resetModules();
    const config = (await import('../next.config')).default;

    expect(config.basePath).toBe('/custom-path');
  });

  it('should set assetPrefix based on basePath', async () => {
    process.env.NEXT_PUBLIC_BASE_PATH = '/custom-path';

    vi.resetModules();
    const config = (await import('../next.config')).default;

    expect(config.assetPrefix).toBe('/custom-path/');
  });

  it('should set trailingSlash to true when basePath is set', async () => {
    process.env.NEXT_PUBLIC_BASE_PATH = '/custom-path';

    vi.resetModules();
    const config = (await import('../next.config')).default;

    expect(config.trailingSlash).toBe(true);
  });

  it('should set trailingSlash to false when basePath is empty', async () => {
    delete process.env.NEXT_PUBLIC_BASE_PATH;

    vi.resetModules();
    const config = (await import('../next.config')).default;

    expect(config.trailingSlash).toBe(false);
  });

  it('should ignore TypeScript errors in build', async () => {
    vi.resetModules();
    const config = (await import('../next.config')).default;

    expect(config.typescript?.ignoreBuildErrors).toBe(true);
  });

  it('should ignore ESLint errors during builds', async () => {
    vi.resetModules();
    const config = (await import('../next.config')).default;

    expect(config.eslint?.ignoreDuringBuilds).toBe(true);
  });

  it('should configure serverExternalPackages', async () => {
    vi.resetModules();
    const config = (await import('../next.config')).default;

    expect(config.serverExternalPackages).toContain('@sentry/node');
    expect(config.serverExternalPackages).toContain(
      '@opentelemetry/instrumentation',
    );
  });

  it('should disable production browser source maps (Sentry uploads then deletes them)', async () => {
    vi.resetModules();
    const config = (await import('../next.config')).default;

    expect(config.productionBrowserSourceMaps).toBe(false);
  });

  // Measured: listing the bare package names cut a cold dev compile of `/` by
  // 6% (125s -> 117s) because nothing matched; the written subpaths cut it by
  // 62% (125s -> 47s). Keep these in step with how the app imports the SDK.
  it('optimizes the SDK barrels by the specifier the app actually imports', async () => {
    vi.resetModules();
    const config = (await import('../next.config')).default;

    const optimized = config.experimental?.optimizePackageImports ?? [];

    expect(optimized).toContain('@iblai/iblai-js/web-containers');
    expect(optimized).toContain('@iblai/iblai-js/web-containers/next');
    expect(optimized).toContain('@iblai/iblai-js/web-utils');
    expect(optimized).toContain('@iblai/iblai-js/data-layer');
    expect(optimized).toContain('@iblai/web-containers');
  });

  // The Sentry plugin injects the browser SDK into the client bundle, so
  // skipping it is what keeps Session Replay out of a dev session.
  it('skips the Sentry plugin in development', async () => {
    const { withSentryConfig } = await import('@sentry/nextjs');
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('NEXT_PUBLIC_IBL_SENTRY_DEV', '');

    vi.resetModules();
    await import('../next.config');

    expect(withSentryConfig).not.toHaveBeenCalled();
  });

  it('applies the Sentry plugin outside development', async () => {
    const { withSentryConfig } = await import('@sentry/nextjs');
    vi.stubEnv('NODE_ENV', 'production');

    vi.resetModules();
    await import('../next.config');

    expect(withSentryConfig).toHaveBeenCalledTimes(1);
  });

  it('keeps the Sentry plugin when development opts back in', async () => {
    const { withSentryConfig } = await import('@sentry/nextjs');
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('NEXT_PUBLIC_IBL_SENTRY_DEV', 'true');

    vi.resetModules();
    await import('../next.config');

    expect(withSentryConfig).toHaveBeenCalledTimes(1);
  });

  it('should transpile required packages', async () => {
    vi.resetModules();
    const config = (await import('../next.config')).default;

    expect(config.transpilePackages).toContain('@iblai/web-utils');
    expect(config.transpilePackages).toContain('@iblai/data-layer');
    expect(config.transpilePackages).toContain('@iblai/web-containers');
  });

  it('should parse NEXT_IMAGE_PATTERNS environment variable', async () => {
    process.env.NEXT_IMAGE_PATTERNS =
      'https://example.com,https://test.amazonaws.com,invalid-url';

    const consoleWarnSpy = vi
      .spyOn(console, 'warn')
      .mockImplementation(() => {});

    vi.resetModules();
    const config = (await import('../next.config')).default;

    expect(config.images?.remotePatterns).toBeDefined();
    expect(config.images?.remotePatterns?.length).toBeGreaterThan(0);

    // Should warn about invalid URL
    expect(consoleWarnSpy).toHaveBeenCalledWith(
      expect.stringContaining('Invalid URL in NEXT_IMAGE_PATTERNS'),
    );

    consoleWarnSpy.mockRestore();
  });

  it('should use default image patterns when NEXT_IMAGE_PATTERNS is not set', async () => {
    delete process.env.NEXT_IMAGE_PATTERNS;

    vi.resetModules();
    const config = (await import('../next.config')).default;

    expect(config.images?.remotePatterns).toBeDefined();
    expect(config.images?.remotePatterns?.length).toBeGreaterThan(0);

    // Check for default patterns
    const hasDefaultPattern = config.images?.remotePatterns?.some(
      (pattern) =>
        pattern.hostname === 'hebbkx1anhila5yf.public.blob.vercel-storage.com',
    );
    expect(hasDefaultPattern).toBe(true);
  });

  it('should configure webpack with polling when USE_POLLING is true', async () => {
    process.env.USE_POLLING = 'true';

    vi.resetModules();
    const config = (await import('../next.config')).default;

    expect(config.webpack).toBeDefined();

    if (config.webpack) {
      const webpackConfig = { watchOptions: {} };
      const result = config.webpack(webpackConfig, { dev: true } as any);

      expect(result.watchOptions).toEqual({
        poll: 1000,
        aggregateTimeout: 300,
      });
    }
  });

  it('should not configure polling when USE_POLLING is false', async () => {
    process.env.USE_POLLING = 'false';

    vi.resetModules();
    const config = (await import('../next.config')).default;

    if (config.webpack) {
      const webpackConfig = { watchOptions: {} };
      const result = config.webpack(webpackConfig, { dev: true } as any);

      expect(result.watchOptions).not.toEqual({
        poll: 1000,
        aggregateTimeout: 300,
      });
    }
  });

  it('should not configure polling in production', async () => {
    process.env.USE_POLLING = 'true';

    vi.resetModules();
    const config = (await import('../next.config')).default;

    if (config.webpack) {
      const webpackConfig = { watchOptions: {} };
      const result = config.webpack(webpackConfig, { dev: false } as any);

      // Should not set polling in production
      expect(result).toBe(webpackConfig);
    }
  });

  it('should return cache-control headers for HTML pages', async () => {
    vi.resetModules();
    const config = (await import('../next.config')).default;

    expect(config.headers).toBeDefined();
    const headers = await config.headers!();
    expect(headers).toEqual([
      {
        source: '/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, must-revalidate',
          },
        ],
      },
      {
        source: '/api/html-preview',
        headers: [{ key: 'Cache-Control', value: 'no-store' }],
      },
    ]);
  });

  // Next applies the last rule that names a header, so the preview page's
  // rule must come after the one for every path.
  it('keeps the page that runs HTML files out of every cache', async () => {
    vi.resetModules();
    const config = (await import('../next.config')).default;

    const headers = await config.headers!();
    const forEveryPath = headers.findIndex(
      ({ source }) => source === '/:path*',
    );
    const forThePreview = headers.findIndex(
      ({ source }) => source === '/api/html-preview',
    );

    expect(forThePreview).toBeGreaterThan(forEveryPath);
    expect(headers[forThePreview].headers).toEqual([
      { key: 'Cache-Control', value: 'no-store' },
    ]);
  });

  // `next dev --turbopack` honours this block, so a rule naming a loader that
  // is not installed would break the dev server rather than sit unused.
  it('declares no turbopack loader the repo does not depend on', async () => {
    vi.resetModules();
    const config = (await import('../next.config')).default;

    expect(config.turbopack?.rules).toBeUndefined();
  });

  it('should parse URL patterns correctly', async () => {
    process.env.NEXT_IMAGE_PATTERNS =
      'https://example.com:8080/path,https://test.amazonaws.com';

    vi.resetModules();
    const config = (await import('../next.config')).default;

    const patterns = config.images?.remotePatterns;
    expect(patterns).toBeDefined();

    // Check that protocol is parsed correctly (without colon)
    const examplePattern = patterns?.find((p) => p.hostname === 'example.com');
    expect(examplePattern?.protocol).toBe('https');

    const testPattern = patterns?.find(
      (p) => p.hostname === 'test.amazonaws.com',
    );
    expect(testPattern?.protocol).toBe('https');
  });

  it('should filter out null patterns from invalid URLs', async () => {
    process.env.NEXT_IMAGE_PATTERNS =
      'https://valid.com,not-a-url,https://also-valid.com';

    const consoleWarnSpy = vi
      .spyOn(console, 'warn')
      .mockImplementation(() => {});

    vi.resetModules();
    const config = (await import('../next.config')).default;

    const patterns = config.images?.remotePatterns || [];

    // Should only have valid patterns
    const hasValid1 = patterns.some((p) => p.hostname === 'valid.com');
    const hasValid2 = patterns.some((p) => p.hostname === 'also-valid.com');
    const hasInvalid = patterns.some((p) => p.hostname === 'not-a-url');

    expect(hasValid1).toBe(true);
    expect(hasValid2).toBe(true);
    expect(hasInvalid).toBe(false);

    consoleWarnSpy.mockRestore();
  });
});
