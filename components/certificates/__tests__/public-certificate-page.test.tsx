import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

let cookie: string | null = null;
vi.mock('next/headers', () => ({
  headers: vi.fn(async () => ({
    get: (key: string) => (key === 'cookie' ? cookie : null),
  })),
}));
const seo = vi.hoisted(() => ({
  buildCertificateMetadata: vi.fn(async (id: string) => ({
    title: `meta ${id}`,
  })),
  certificateJsonLd: vi.fn(async (certificate: { entityId: string }) => ({
    id: certificate.entityId,
  })),
  fetchPublicCertificate: vi.fn(),
  tenantFromCookies: vi.fn((value: string | null) => (value ? 'acme' : 'main')),
  platformNameFromCookies: vi.fn((value: string | null) =>
    value ? 'Acme University' : null,
  ),
  tenantLogoUrl: vi.fn((tenant: string) => `https://dm/orgs/${tenant}/logo/`),
}));
vi.mock('@/lib/seo-certificate', () => seo);
vi.mock('@/components/seo/json-ld', () => ({
  JsonLd: ({ data }: { data: unknown }) => (
    <script data-testid="json-ld">{JSON.stringify(data)}</script>
  ),
}));
vi.mock('../public-certificate', () => ({
  PublicCertificate: (props: {
    entityId: string;
    logo?: string | null;
    platformName?: string | null;
    inApp?: boolean;
  }) => (
    <div
      data-testid="public-certificate"
      data-entity={props.entityId}
      data-logo={props.logo ?? ''}
      data-platform={props.platformName ?? ''}
      data-in-app={String(!!props.inApp)}
    />
  ),
}));

import {
  PublicCertificatePage,
  certificatePageMetadata,
} from '../public-certificate-page';

const params = Promise.resolve({ credential_id: 'a%201' });

describe('certificate page', () => {
  beforeEach(() => {
    seo.fetchPublicCertificate.mockReset();
    cookie = null;
  });

  it('builds its metadata from the decoded id', async () => {
    expect(await certificatePageMetadata({ params })).toEqual({
      title: 'meta a 1',
    });
  });

  it('renders the certificate with structured data and the visitor tenant logo', async () => {
    seo.fetchPublicCertificate.mockResolvedValue({ entityId: 'a 1' });
    cookie = 'ibl_current_tenant=x';
    render(await PublicCertificatePage({ params }));
    expect(screen.getByTestId('json-ld')).toHaveTextContent('{"id":"a 1"}');
    const certificate = screen.getByTestId('public-certificate');
    expect(certificate).toHaveAttribute('data-entity', 'a 1');
    expect(certificate).toHaveAttribute(
      'data-logo',
      'https://dm/orgs/acme/logo/',
    );
    expect(certificate).toHaveAttribute('data-in-app', 'false');
    expect(certificate).toHaveAttribute('data-platform', 'Acme University');
    expect(seo.tenantFromCookies).toHaveBeenCalledWith('ibl_current_tenant=x');
  });

  it('leaves structured data out when the certificate is gone', async () => {
    seo.fetchPublicCertificate.mockResolvedValue(null);
    render(await PublicCertificatePage({ params }));
    expect(screen.queryByTestId('json-ld')).not.toBeInTheDocument();
    expect(screen.getByTestId('public-certificate')).toHaveAttribute(
      'data-logo',
      'https://dm/orgs/main/logo/',
    );
  });
});
