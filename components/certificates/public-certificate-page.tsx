import type { Metadata } from 'next';
import { headers } from 'next/headers';

import { JsonLd } from '@/components/seo/json-ld';
import {
  buildCertificateMetadata,
  certificateJsonLd,
  fetchPublicCertificate,
  platformNameFromCookies,
  tenantFromCookies,
  tenantLogoUrl,
} from '@/lib/seo-certificate';

import { PublicCertificate } from './public-certificate';

export type CertificateRouteParams = {
  params: Promise<{ credential_id: string }>;
};

export async function certificatePageMetadata({
  params,
}: CertificateRouteParams): Promise<Metadata> {
  const { credential_id } = await params;
  return buildCertificateMetadata(decodeURIComponent(credential_id));
}

/** The shared certificate, with its structured data in the server HTML for crawlers. */
export async function PublicCertificatePage({
  params,
}: CertificateRouteParams) {
  const entityId = decodeURIComponent((await params).credential_id);
  const [certificate, headersList] = await Promise.all([
    fetchPublicCertificate(entityId),
    headers(),
  ]);
  const cookie = headersList.get('cookie');
  const logo = tenantLogoUrl(tenantFromCookies(cookie));
  return (
    <>
      {certificate && <JsonLd data={await certificateJsonLd(certificate)} />}
      <PublicCertificate
        entityId={entityId}
        logo={logo}
        platformName={platformNameFromCookies(cookie)}
      />
    </>
  );
}
