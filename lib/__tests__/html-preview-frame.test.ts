import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

const configureHtmlPreview = vi.hoisted(() => vi.fn());

vi.mock('@iblai/iblai-js/web-containers', () => ({ configureHtmlPreview }));

// Fresh module each time: the registration happens once, as the module loads.
async function load(basePath?: string) {
  configureHtmlPreview.mockClear();
  vi.stubEnv('NEXT_PUBLIC_BASE_PATH', basePath);
  vi.resetModules();
  return import('@/lib/html-preview-frame');
}

afterEach(() => vi.unstubAllEnvs());

describe('html preview frame registration', () => {
  it.each([undefined, ''])(
    'registers /api/html-preview as the module loads when the base path is %j',
    async (basePath) => {
      const { HTML_PREVIEW_FRAME_URL } = await load(basePath);

      expect(HTML_PREVIEW_FRAME_URL).toBe('/api/html-preview');
      expect(configureHtmlPreview).toHaveBeenCalledTimes(1);
      expect(configureHtmlPreview).toHaveBeenCalledWith({
        frameUrl: '/api/html-preview',
      });
    },
  );

  it('registers the address under the base path, with a trailing slash, when there is one', async () => {
    const { HTML_PREVIEW_FRAME_URL } = await load('/os');

    expect(HTML_PREVIEW_FRAME_URL).toBe('/os/api/html-preview/');
    expect(configureHtmlPreview).toHaveBeenCalledTimes(1);
    expect(configureHtmlPreview).toHaveBeenCalledWith({
      frameUrl: '/os/api/html-preview/',
    });
  });

  it('is the first import of the providers file', () => {
    // Imports run in the order they are written, and the SDK's guard against
    // a previewed page's messages has to be listening before any listener
    // the modules after it add.
    const providers = readFileSync(
      resolve(process.cwd(), 'providers/index.tsx'),
      'utf8',
    );

    expect(providers.match(/^import\b[^;]*;/m)?.[0]).toBe(
      "import '@/lib/html-preview-frame';",
    );
  });
});
