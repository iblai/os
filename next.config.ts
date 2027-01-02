import { withSentryConfig } from '@sentry/nextjs';
import createNextIntlPlugin from 'next-intl/plugin';
import withBundleAnalyzer from '@next/bundle-analyzer';
import type { NextConfig } from 'next';
import type { RemotePattern } from 'next/dist/shared/lib/image-config';
import { sentryEnabled } from './lib/sentry-enabled';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

// Opt-in bundle analyzer: `ANALYZE=true pnpm build` emits a treemap of every
// chunk under .next/analyze/ so first-load weight is measured, not guessed.
const withAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});

// Sourcemap generation is heavy (multi-GB) and only pays off if the maps are
// actually uploaded to Sentry — which requires SENTRY_AUTH_TOKEN at build time.
// With no token they were generated and thrown away, OOM-ing the 7GB CI runners
// (the "stuck PR builds"). Gate the Sentry sourcemap pipeline on the token.
const uploadSourcemaps = !!process.env.SENTRY_AUTH_TOKEN;

const envPatterns = process.env.NEXT_IMAGE_PATTERNS?.trim();
const rawPatterns = envPatterns
  ? envPatterns.split(',')
  : [
      'https://hebbkx1anhila5yf.public.blob.vercel-storage.com',
      'https://s3.*.amazonaws.com',
      'https://base.manager.iblai.tech',
      'https://base.manager.iblai.org',
      'https://base.manager.iblai.app',
      'https://base.manager.dev2.iblai.org',
      'https://base.manager.ai.syr.edu',
      'https://api.iblai.org',
      'https://api.iblai.app',
      'https://os.ibl.ai',
      'https://mentorai.iblai.org',
    ];

const remotePatterns = rawPatterns
  .map((url: string) => {
    try {
      const u = new URL(url);
      return {
        protocol: u.protocol.replace(':', ''),
        hostname: u.hostname,
      };
    } catch {
      console.warn(`⚠️ Invalid URL in NEXT_IMAGE_PATTERNS: ${url}`);
      return null;
    }
  })
  .filter(Boolean) as RemotePattern[];

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

// ---------------------------------------------------------------------------
// Immutable, deployment-ID-namespaced static hosting.
//
// deploymentId = the release version (matches how images are tagged), so a
// build's assets live at a stable, human-meaningful path and rollback is just
// re-deploying the previous image tag against its retained assets.
//
// When NEXT_PUBLIC_ASSET_CDN is set (web/server build only — Tauri & offline
// exports leave it UNSET so their assets stay self-contained relative paths),
// every /_next/* asset URL is prefixed with the CDN host under
//   apps/<app>/<version>/
// so all builds' immutable assets coexist in one shared store and node build
// skew can no longer cause ChunkLoadError. Unset → existing basePath behavior,
// i.e. this change is a no-op until the CDN env is provided.
// ---------------------------------------------------------------------------
const appName = process.env.NEXT_PUBLIC_APP_NAME || 'os';
const deploymentId =
  process.env.DEPLOYMENT_ID ||
  process.env.APP_VERSION ||
  process.env.npm_package_version ||
  'dev';
// Accept the CDN host with OR without a scheme ("assets.ibl.ai" or
// "https://assets.ibl.ai"). Next requires assetPrefix to be an absolute URL
// (or leading-slash), so default a bare host to https:// — otherwise the build
// fails with "assetPrefix must start with a leading slash or be an absolute URL".
let assetCdnBase = process.env.NEXT_PUBLIC_ASSET_CDN?.trim().replace(
  /\/+$/,
  '',
);
if (assetCdnBase && !/^https?:\/\//i.test(assetCdnBase)) {
  assetCdnBase = `https://${assetCdnBase}`;
}
const cdnAssetPrefix = assetCdnBase
  ? `${assetCdnBase}/apps/${appName}/${deploymentId}`
  : '';

const assetPrefix = cdnAssetPrefix || (basePath ? `${basePath}/` : '');

const nextConfig: NextConfig = {
  output: 'standalone', // <- this generates .next/standalone
  // Pin the file-tracing root to this project so the standalone output lands at
  // .next/standalone/server.js. Without this, a stray lockfile in a parent dir
  // (e.g. ~/package-lock.json) makes Next infer a higher workspace root and nest
  // the output under .next/standalone/<path>/, which breaks server-wrapper.js and
  // static asset serving.
  outputFileTracingRoot: process.cwd(),
  basePath,
  assetPrefix,
  // Deterministic build ID = release version. Keeps the buildId stable across
  // rebuilds of a release and lets RSC/Server-Action version checks line up
  // across a rolling fleet. (The versioned assetPrefix already isolates each
  // deployment's assets; this is belt-and-suspenders.)
  generateBuildId: async () => deploymentId,
  // Assets are cross-origin once served from the CDN — emit crossorigin on the
  // injected <script>/<link> tags so error reporting + integrity work.
  crossOrigin: 'anonymous',
  trailingSlash: !!basePath,
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns,
  },
  experimental: {
    // Tree-shake barrel exports from these heavy libraries so only what's
    // actually used is bundled. Next optimizes a built-in list by default;
    // these are large ones this app uses that aren't covered.
    optimizePackageImports: [
      'recharts',
      'date-fns',
      'lucide-react',
      // Dev does not tree-shake, so a route importing one SDK component pulls
      // the whole ~6k-file tree behind these barrels. Matched against the
      // specifier as written: `@iblai/iblai-js` alone never fires.
      '@iblai/iblai-js/web-containers',
      '@iblai/iblai-js/web-containers/next',
      '@iblai/iblai-js/web-utils',
      '@iblai/iblai-js/data-layer',
      '@iblai/web-containers',
    ],
  },
  // Prevent CDN/browser from serving stale HTML that references old chunk hashes.
  // Static assets under /_next/static/ already get immutable caching from Next.js.
  async headers() {
    return [
      {
        // HTML pages — always revalidate so chunk references are fresh
        source: '/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, must-revalidate',
          },
        ],
      },
      {
        // The page that runs an HTML file an agent shared. Its policy is all
        // that holds the file in, so no copy of it may be kept: a stored one
        // would outlive a fix. The rule above would otherwise win over the
        // route's own header.
        source: '/api/html-preview',
        headers: [{ key: 'Cache-Control', value: 'no-store' }],
      },
    ];
  },
  serverExternalPackages: [
    'import-in-the-middle',
    'require-in-the-middle',
    '@opentelemetry/instrumentation',
    '@sentry/node',
    '@sentry/node-core',
  ],
  productionBrowserSourceMaps: false,
  // Empty on purpose: a rule here names a loader Turbopack must resolve, and
  // @svgr/webpack is not a dependency. Add both together if SVGs ever become
  // modules rather than image URLs.
  turbopack: {},
  webpack: (config, { dev }) => {
    if (dev) {
      // Only use polling in Docker/container environments where file watching doesn't work
      // On macOS/local development, the default file watcher is more reliable
      const usePolling = process.env.USE_POLLING === 'true';
      if (usePolling) {
        config.watchOptions = {
          poll: 1000,
          aggregateTimeout: 300,
        };
      }
    }
    return config;
  },
  transpilePackages: [
    '@tauri-apps/api',
    '@iblai/iblai-js',
    '@iblai/web-utils',
    '@iblai/data-layer',
    '@iblai/web-containers',
    // react-gravatar (used by the SDK's UserAvatar) is now externalized by
    // web-containers (>=1.44.3). It is ES5 CJS doing
    // `_interopRequireDefault(require('query-string')).default.stringify(...)`;
    // Next must transpile it so that interop resolves correctly — otherwise the
    // avatar throws "g.default.stringify is not a function" and crashes the page.
    'react-gravatar',
  ],
};
const sentryWebpackPluginOptions = {
  silent: false,
  org: 'ibl-ai',
  project: 'mentorai-iblai-app',
  widenClientFileUpload: uploadSourcemaps,
  // Upload source maps to Sentry (requires SENTRY_AUTH_TOKEN at build time),
  // then delete the emitted .map files so they are never served publicly.
  // When there's no token, disable the whole pipeline so `next build` doesn't
  // generate multi-GB maps only to discard them (the OOM/hang root cause).
  sourcemaps: {
    disable: !uploadSourcemaps,
    deleteSourcemapsAfterUpload: true,
  },
  // Sentry SDK v10 moved these under `webpack`:
  // - `disableLogger` -> `webpack.treeshake.removeDebugLogging`
  // - `automaticVercelMonitors` -> `webpack.automaticVercelMonitors`
  webpack: {
    treeshake: {
      removeDebugLogging: true,
    },
    automaticVercelMonitors: false,
  },
};

// Dev skips the plugin for its build-time cost only. It does NOT keep the
// browser SDK out: Next loads instrumentation-client.ts itself, through its own
// `private-next-instrumentation-client` alias, so that file's `import * as
// Sentry` stays in the dev graph either way and the guard inside it is what
// actually stops Sentry starting. Do not drop that guard.
export default withAnalyzer(
  sentryEnabled
    ? withSentryConfig(withNextIntl(nextConfig), sentryWebpackPluginOptions)
    : withNextIntl(nextConfig),
);
