import { describe, it, expect, vi } from 'vitest';

const components = vi.hoisted(() => ({
  PublicCertificatePage: vi.fn(),
  certificatePageMetadata: vi.fn(),
}));
vi.mock('@/components/certificates/public-certificate-page', () => components);
const social = vi.hoisted(() => ({
  renderCertificateSocialImage: vi.fn(async (id: string) => `image ${id}`),
}));
vi.mock('@/lib/certificate-social-image', () => social);

import Page, * as page from '../page';
import OpenGraphImage, * as opengraph from '../opengraph-image';
import TwitterImage, * as twitter from '../twitter-image';

describe('certificate route', () => {
  it('serves the shared certificate page fresh, with its metadata', () => {
    expect(Page).toBe(components.PublicCertificatePage);
    expect(page.generateMetadata).toBe(components.certificatePageMetadata);
    expect(page.dynamic).toBe('force-dynamic');
  });

  it.each([
    ['opengraph', OpenGraphImage, opengraph],
    ['twitter', TwitterImage, twitter],
  ])(
    'renders the %s image for the decoded id',
    async (_name, Image, module) => {
      expect(
        await Image({ params: Promise.resolve({ credential_id: 'a%201' }) }),
      ).toBe('image a 1');
      expect(social.renderCertificateSocialImage).toHaveBeenCalledWith('a 1');
      expect(module.size).toEqual({ width: 1200, height: 630 });
      expect(module.contentType).toBe('image/png');
      expect(module.dynamic).toBe('force-dynamic');
    },
  );
});
