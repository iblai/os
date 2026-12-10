import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('next/headers', () => ({
  headers: vi.fn(async () => ({
    get: (key: string) => (key.toLowerCase() === 'host' ? 'os.ibl.ai' : null),
  })),
}));

vi.mock('@/lib/config', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/config')>();
  return {
    ...actual,
    config: {
      ...actual.config,
      dmUrl: () => 'https://api.example.com/dm',
      mainTenantKey: () => 'main',
    },
  };
});

import {
  buildCertificateMetadata,
  certificateJsonLd,
  certificateSeoText,
  fetchPublicCertificate,
  formatIssuedOn,
  platformNameFromCookies,
  sealLines,
  tenantFromCookies,
  tenantLogoUrl,
} from '@/lib/seo-certificate';

const certificate = {
  entityId: 'a1',
  issuedOn: '2026-11-26 07:38:08.324636+00:00',
  credentialDetails: { name_override: null, signatories: [] },
  recipient: { name: 'Ada Lovelace' },
  course: { name: 'Logic I', course_id: 'course-v1:x+y+z' },
};

const fetchMock = vi.fn();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

describe('fetchPublicCertificate', () => {
  it('reads the anonymous assertion on DM, fresh, and treats any failure as missing', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => certificate,
    });
    expect(await fetchPublicCertificate('a/1')).toEqual(certificate);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.com/dm/api/credentials/public/assertions/a%2F1/',
      { headers: { Accept: 'application/json' }, cache: 'no-store' },
    );

    fetchMock.mockResolvedValueOnce({ ok: false, status: 404 });
    expect(await fetchPublicCertificate('gone')).toBeNull();
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    expect(await fetchPublicCertificate('offline')).toBeNull();
    expect(await fetchPublicCertificate('')).toBeNull();
  });
});

describe('certificateSeoText', () => {
  it('names the recipient and course, with fallbacks for what is missing', () => {
    expect(certificateSeoText(certificate)).toEqual({
      recipient: 'Ada Lovelace',
      itemName: 'Logic I',
      certificateTitle: 'Certificate of Achievement',
      issuedOn: 'Nov 26, 2026',
      title: 'Ada Lovelace earned a certificate for Logic I',
      description:
        'Verified certificate issued to Ada Lovelace for completing Logic I on Nov 26, 2026. View and verify it online.',
    });
    expect(
      certificateSeoText({
        ...certificate,
        issuedOn: 'bad',
        credentialDetails: { name_override: 'Diploma' },
        recipient: null,
      }),
    ).toMatchObject({
      title: 'Certificate for Logic I',
      certificateTitle: 'Diploma',
      issuedOn: null,
      description:
        'Verified certificate issued for completing Logic I. View and verify it online.',
    });
    expect(
      certificateSeoText({
        ...certificate,
        recipient: { name: ' Ada ' },
        course: null,
      }).title,
    ).toBe('Ada earned the Certificate of Achievement');
    expect(
      certificateSeoText({ ...certificate, recipient: null, course: null })
        .title,
    ).toBe('Certificate of Achievement');
  });

  it('formats issue dates and rejects bad ones', () => {
    expect(formatIssuedOn('2026-11-26 07:38:08+00:00')).toBe('Nov 26, 2026');
    expect(formatIssuedOn('bad')).toBeNull();
    expect(formatIssuedOn(null)).toBeNull();
  });
});

describe('buildCertificateMetadata', () => {
  it('indexes a live certificate on its canonical page and leaves the social image to the route', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => certificate,
    });
    const metadata = await buildCertificateMetadata('a1');
    expect(metadata.title).toBe(
      'Ada Lovelace earned a certificate for Logic I',
    );
    expect(metadata.robots).toMatchObject({ index: true, follow: true });
    expect((metadata.alternates as { canonical: string }).canonical).toBe(
      'https://os.ibl.ai/certificates/a1',
    );
    expect(metadata.openGraph).not.toHaveProperty('images');
    expect(metadata.twitter).not.toHaveProperty('images');
    expect(metadata.openGraph).toMatchObject({
      url: 'https://os.ibl.ai/certificates/a1',
    });
  });

  it('keeps a missing certificate out of the index', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 404 });
    const metadata = await buildCertificateMetadata('gone');
    expect(metadata.title).toBe('Certificate not found');
    expect(metadata.robots).toMatchObject({ index: false });
  });
});

describe('certificateJsonLd', () => {
  it('describes the credential as held by its recipient, or on its own', async () => {
    expect(await certificateJsonLd(certificate)).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: 'Ada Lovelace',
      hasCredential: {
        '@type': 'EducationalOccupationalCredential',
        name: 'Ada Lovelace earned a certificate for Logic I',
        alternateName: 'Certificate of Achievement',
        description:
          'Verified certificate issued to Ada Lovelace for completing Logic I on Nov 26, 2026. View and verify it online.',
        credentialCategory: 'certificate',
        identifier: 'a1',
        url: 'https://os.ibl.ai/certificates/a1',
        about: { '@type': 'Course', name: 'Logic I' },
        dateCreated: '2026-11-26T07:38:08.324636+00:00',
      },
    });
    const bare = await certificateJsonLd({
      ...certificate,
      recipient: null,
      course: null,
      issuedOn: '',
    });
    expect(bare).toMatchObject({
      '@type': 'EducationalOccupationalCredential',
      identifier: 'a1',
    });
    expect(bare).not.toHaveProperty('about');
    expect(bare).not.toHaveProperty('dateCreated');
  });
});

describe('tenant for a visitor', () => {
  it('reads the current-tenant cookie, else falls back to the main tenant', () => {
    const cookie = `a=1; ibl_current_tenant=${encodeURIComponent(JSON.stringify({ key: 'acme' }))}`;
    expect(tenantFromCookies(cookie)).toBe('acme');
    expect(tenantFromCookies('ibl_current_tenant=%7Bnot-json')).toBe('main');
    expect(tenantFromCookies('ibl_current_tenant=%7B%7D')).toBe('main');
    expect(tenantFromCookies(null)).toBe('main');
    expect(tenantLogoUrl('a c')).toBe(
      'https://api.example.com/dm/api/core/orgs/a%20c/logo/',
    );
    expect(tenantFromCookies('ibl_current_tenant=%22text%22')).toBe('main');
  });

  it('reads the platform name from the current-tenant cookie, when it has one', () => {
    const cookie = `ibl_current_tenant=${encodeURIComponent(
      JSON.stringify({ key: 'acme', platform_name: 'Acme University' }),
    )}`;
    expect(platformNameFromCookies(cookie)).toBe('Acme University');
    expect(
      platformNameFromCookies('ibl_current_tenant=%7B%22key%22%3A%22a%22%7D'),
    ).toBeNull();
    expect(platformNameFromCookies('ibl_current_tenant=%7Bbroken')).toBeNull();
    expect(platformNameFromCookies(null)).toBeNull();
  });

  it('splits a seal label onto two lines', () => {
    expect(sealLines('Course certificate')).toEqual(['COURSE', 'CERTIFICATE']);
    expect(sealLines('Certificate')).toEqual(['CERTIFICATE']);
    expect(sealLines(' ')).toEqual([]);
  });
});
