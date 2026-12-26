import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactElement } from 'react';

const rendered = vi.hoisted(() => ({
  element: null as ReactElement | null,
  options: null as unknown,
}));
vi.mock('next/og', () => ({
  ImageResponse: class {
    constructor(element: ReactElement, options: unknown) {
      rendered.element = element;
      rendered.options = options;
    }
  },
}));
const lookup = vi.hoisted(() => vi.fn());
vi.mock('@/lib/seo-certificate', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/seo-certificate')>()),
  fetchPublicCertificate: lookup,
}));

import { renderCertificateSocialImage } from '@/lib/certificate-social-image';

const markup = () => renderToStaticMarkup(rendered.element as ReactElement);

describe('renderCertificateSocialImage', () => {
  beforeEach(() => lookup.mockReset());

  it('draws the recipient, course, date, seal and verified mark at 1200x630', async () => {
    lookup.mockResolvedValue({
      entityId: 'a1',
      issuedOn: '2026-11-26 07:38:08+00:00',
      credentialDetails: { name_override: 'Diploma' },
      recipient: { name: 'Ada Lovelace' },
      course: { name: 'Logic I' },
    });
    await renderCertificateSocialImage('a1');
    expect(lookup).toHaveBeenCalledWith('a1');
    expect(rendered.options).toEqual({ width: 1200, height: 630 });
    const html = markup();
    for (const text of [
      'Nov 26, 2026',
      'Ada Lovelace',
      'has successfully completed',
      'Logic I',
      'Diploma',
      'Verified certificate',
      'COURSE',
      'CERTIFICATE',
    ]) {
      expect(html).toContain(text);
    }
  });

  it('falls back to the title and a plain seal when details are missing', async () => {
    lookup.mockResolvedValue({
      entityId: 'a1',
      issuedOn: 'bad',
      credentialDetails: null,
      recipient: null,
      course: null,
    });
    await renderCertificateSocialImage('a1');
    const html = markup();
    expect(html).toContain('Certificate of Achievement');
    expect(html).toContain('Verified certificate');
    expect(html).not.toContain('has successfully completed');
    expect(html).not.toContain('COURSE');
  });

  it('says a missing certificate is no longer available', async () => {
    lookup.mockResolvedValue(null);
    await renderCertificateSocialImage('gone');
    const html = markup();
    expect(html).toContain('This certificate is no longer available');
    expect(html).not.toContain('Verified certificate');
  });
});
