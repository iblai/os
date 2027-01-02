import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Capture what instrumentation-client passes to Sentry without running the real SDK.
const init = vi.fn();
// Typed with the options argument the real `replayIntegration` receives;
// a zero-arg implementation makes `mock.calls[0][0]` a type error.
const replayIntegration = vi.fn((_options?: Record<string, unknown>) => ({
  name: 'Replay',
}));
const captureConsoleIntegration = vi.fn(() => ({ name: 'CaptureConsole' }));
const captureRouterTransitionStart = vi.fn();

vi.mock('@sentry/nextjs', () => ({
  init,
  replayIntegration,
  captureConsoleIntegration,
  captureRouterTransitionStart,
}));

vi.mock('@/lib/config', () => ({
  getEnv: (_key: string, fallback: string) => fallback,
}));

describe('instrumentation-client', () => {
  beforeEach(() => {
    vi.resetModules();
    init.mockClear();
    replayIntegration.mockClear();
    captureConsoleIntegration.mockClear();
  });

  it('initializes Sentry once with performance-tuned sampling', async () => {
    await import('../instrumentation-client');

    expect(init).toHaveBeenCalledTimes(1);
    const cfg = init.mock.calls[0][0];

    // Performance tracing dialed down from 1.0 — 100% tracing on every session
    // is unnecessary overhead in production.
    expect(cfg.tracesSampleRate).toBe(0.1);
    // Replay sampling intentionally unchanged.
    expect(cfg.replaysSessionSampleRate).toBe(0.1);
    expect(cfg.replaysOnErrorSampleRate).toBe(1.0);
  });

  // Next calls this export on every client navigation; without it a navigation
  // is not tied to its trace.
  it('exports the router transition hook Next looks for', async () => {
    const mod = await import('../instrumentation-client');

    expect(mod.onRouterTransitionStart).toBe(captureRouterTransitionStart);
  });

  // Console errors carry per-person parts; without this hook each became its
  // own Sentry issue (iblai/iblai-platform#3073).
  it('groups console errors with the shared fingerprint hook', async () => {
    await import('../instrumentation-client');
    const { sentryBeforeSend } = await import('../lib/sentry-fingerprint');

    expect(init.mock.calls[0][0].beforeSend).toBe(sentryBeforeSend);
  });

  it('configures Session Replay to mask text, block media, and cap mutations', async () => {
    await import('../instrumentation-client');

    expect(replayIntegration).toHaveBeenCalledTimes(1);
    const replayOpts = replayIntegration.mock.calls[0][0];
    expect(replayOpts).toMatchObject({
      maskAllText: true,
      blockAllMedia: true,
      mutationLimit: 1500,
      mutationBreadcrumbLimit: 500,
    });
  });

  // Sentry has no DSN env var to clear: the config falls back to a hardcoded
  // one, so dev would otherwise record every local session.
  describe('development opt-out', () => {
    afterEach(() => {
      vi.unstubAllEnvs();
    });

    it('does not initialize Sentry in development', async () => {
      vi.stubEnv('NODE_ENV', 'development');
      vi.stubEnv('NEXT_PUBLIC_IBL_SENTRY_DEV', '');

      vi.resetModules();
      await import('../instrumentation-client');

      expect(init).not.toHaveBeenCalled();
      expect(replayIntegration).not.toHaveBeenCalled();
    });

    it('initializes when development opts back in', async () => {
      vi.stubEnv('NODE_ENV', 'development');
      vi.stubEnv('NEXT_PUBLIC_IBL_SENTRY_DEV', 'true');

      vi.resetModules();
      await import('../instrumentation-client');

      expect(init).toHaveBeenCalledTimes(1);
    });
  });

  // A shared file's link opens the file for anyone who holds it
  // (iblai/iblai-platform#3000), so its signature must never reach Sentry.
  describe('signed file links', () => {
    const STORAGE_LINK =
      'https://media-bucket.s3.amazonaws.com/artifacts/binary/report.pdf' +
      '?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIA%2Fs3&X-Amz-Signature=abc123';
    const STORAGE_FILE =
      'https://media-bucket.s3.amazonaws.com/artifacts/binary/report.pdf';
    const DM_LINK =
      'https://api.example.com/media/artifacts/binary/report.pdf?sig=1795000000%3AaBcD';
    const DM_FILE = 'https://api.example.com/media/artifacts/binary/report.pdf';
    const API_URL =
      'https://api.example.com/api/ai-mentor/orgs/acme/sessions/?page=2';

    const loadConfig = async () => {
      await import('../instrumentation-client');
      return init.mock.calls[0][0];
    };

    it('drops the signature from the address of a request breadcrumb', async () => {
      const { beforeBreadcrumb } = await loadConfig();
      const fetchData = { method: 'GET', url: DM_LINK };

      const breadcrumb = beforeBreadcrumb({
        category: 'fetch',
        type: 'http',
        data: fetchData,
      });

      expect(breadcrumb).toEqual({
        category: 'fetch',
        type: 'http',
        data: { method: 'GET', url: DM_FILE },
      });
      // Sentry hands the same object to its other handlers.
      expect(fetchData.url).toBe(DM_LINK);
      expect(
        beforeBreadcrumb({ category: 'xhr', data: { url: STORAGE_LINK } }).data
          .url,
      ).toBe(STORAGE_FILE);
    });

    it('leaves every other breadcrumb as it is', async () => {
      const { beforeBreadcrumb } = await loadConfig();
      const request = { category: 'fetch', data: { url: API_URL } };
      const click = { category: 'ui.click', message: 'button' };

      expect(beforeBreadcrumb(request)).toEqual(request);
      expect(beforeBreadcrumb(click)).toBe(click);
    });

    it('drops the signature from the request and resource spans of a trace', async () => {
      const { beforeSendSpan } = await loadConfig();

      const resource = beforeSendSpan({
        op: 'resource.iframe',
        description: STORAGE_LINK,
        data: { 'url.full': STORAGE_LINK, 'server.address': 'media-bucket' },
      });
      expect(resource).toEqual({
        op: 'resource.iframe',
        description: STORAGE_FILE,
        data: { 'url.full': STORAGE_FILE, 'server.address': 'media-bucket' },
      });

      const request = beforeSendSpan({
        op: 'http.client',
        description: `GET ${DM_FILE}`,
        data: {
          'http.url': DM_LINK,
          'url.full': DM_LINK,
          'http.query': '?sig=1795000000%3AaBcD',
        },
      });
      expect(request.data).toEqual({
        'http.url': DM_FILE,
        'url.full': DM_FILE,
        'http.query': '',
      });

      const other = {
        op: 'http.client',
        description: `GET ${API_URL}`,
        data: { 'http.url': API_URL, 'http.query': '?page=2' },
      };
      expect(beforeSendSpan(other)).toEqual(other);
    });

    it("drops the signature from the replay's list of what the page loaded", async () => {
      await loadConfig();
      const { beforeAddRecordingEvent } = replayIntegration.mock
        .calls[0][0] as {
        beforeAddRecordingEvent: (event: unknown) => unknown;
      };
      const loaded = (description: string) => ({
        type: 5,
        timestamp: 1,
        data: {
          tag: 'performanceSpan',
          payload: { op: 'resource.iframe', description, data: { size: 9 } },
        },
      });

      expect(beforeAddRecordingEvent(loaded(STORAGE_LINK))).toEqual(
        loaded(STORAGE_FILE),
      );
      expect(beforeAddRecordingEvent(loaded(API_URL))).toEqual(loaded(API_URL));

      const breadcrumb = {
        type: 5,
        timestamp: 1,
        data: { tag: 'breadcrumb', payload: { category: 'ui.click' } },
      };
      expect(beforeAddRecordingEvent(breadcrumb)).toBe(breadcrumb);
    });
  });
});
