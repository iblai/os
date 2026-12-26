import { cache } from 'react';
import type { Metadata } from 'next';

import { config } from '@/lib/config';
import { publicCertificatePath } from '@/lib/certificates';
import { buildMetadata, getSiteUrl, joinUrl } from '@/lib/seo';

export interface CertificateSignatory {
  name: string;
  title?: string | null;
  signature?: string | null;
}

/** DM's anonymous copy of an issued certificate. */
export interface PublicCertificate {
  entityId: string;
  issuedOn: string;
  credentialDetails?: {
    name_override?: string | null;
    signatories?: CertificateSignatory[];
    issuerDetails?: {
      name?: string | null;
      signatories?: CertificateSignatory[];
    } | null;
  } | null;
  recipient?: { name?: string | null } | null;
  course?: { name?: string | null; course_id?: string } | null;
}

export const CERTIFICATE_FALLBACK_TITLE = 'Certificate of Achievement';

/**
 * The anonymous assertion lookup, read on the server so crawlers (LinkedIn,
 * Facebook, X, search engines) get the certificate in the HTML. Revoked and
 * unknown ids come back as `null` (DM answers 404). Cached per request so the
 * metadata, the page and the social image share one call.
 */
export const fetchPublicCertificate = cache(
  async (entityId: string): Promise<PublicCertificate | null> => {
    if (!entityId) return null;
    try {
      const response = await fetch(
        `${config.dmUrl()}/api/credentials/public/assertions/${encodeURIComponent(entityId)}/`,
        { headers: { Accept: 'application/json' }, cache: 'no-store' },
      );
      if (!response.ok) return null;
      return (await response.json()) as PublicCertificate;
    } catch {
      return null;
    }
  },
);

/** The logo printed on the certificate for a visitor: the organisation's org logo on DM. */
export const tenantLogoUrl = (tenantKey: string) =>
  `${config.dmUrl()}/api/core/orgs/${encodeURIComponent(tenantKey)}/logo/`;

/** The visitor's current tenant as its cookie (`ibl_current_tenant`) carries it. */
function currentTenantCookie(
  cookieString: string | null,
): Record<string, unknown> | null {
  const raw = cookieString
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('ibl_current_tenant='))
    ?.slice('ibl_current_tenant='.length);
  if (!raw) return null;
  try {
    const tenant = JSON.parse(decodeURIComponent(raw));
    return tenant && typeof tenant === 'object' ? tenant : null;
  } catch {
    return null;
  }
}

/** The tenant a visitor's cookies name, else the main one. */
export function tenantFromCookies(cookieString: string | null): string {
  const key = currentTenantCookie(cookieString)?.key;
  return typeof key === 'string' && key ? key : config.mainTenantKey();
}

/** The platform name a visitor's cookies carry, if any. */
export function platformNameFromCookies(
  cookieString: string | null,
): string | null {
  const name = currentTenantCookie(cookieString)?.platform_name;
  return typeof name === 'string' && name ? name : null;
}

export const formatIssuedOn = (value: string | null | undefined) => {
  if (!value) return null;
  const date = new Date(value.replace(' ', 'T'));
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
};

/** The words a share, a search result or a social card uses for a certificate. */
export function certificateSeoText(certificate: PublicCertificate) {
  const recipient = certificate.recipient?.name?.trim() || null;
  const itemName = certificate.course?.name?.trim() || null;
  const certificateTitle =
    certificate.credentialDetails?.name_override?.trim() ||
    CERTIFICATE_FALLBACK_TITLE;
  const issuedOn = formatIssuedOn(certificate.issuedOn);
  const achievement = itemName
    ? `a certificate for ${itemName}`
    : `the ${certificateTitle}`;
  const title = recipient
    ? `${recipient} earned ${achievement}`
    : itemName
      ? `Certificate for ${itemName}`
      : certificateTitle;
  const description = [
    `Verified certificate issued${recipient ? ` to ${recipient}` : ''}`,
    itemName ? ` for completing ${itemName}` : '',
    issuedOn ? ` on ${issuedOn}` : '',
    '. View and verify it online.',
  ].join('');
  return {
    recipient,
    itemName,
    certificateTitle,
    issuedOn,
    title,
    description,
  };
}

/**
 * Metadata for a shared certificate. Both `/certificates/<id>` and its
 * `/credentials/<id>` alias name the `/certificates` URL as canonical, so
 * shares and search results collect on one address. The social image comes
 * from the segment's `opengraph-image` / `twitter-image` files, so the
 * default image is left out of the Open Graph and Twitter blocks.
 */
export async function buildCertificateMetadata(
  entityId: string,
): Promise<Metadata> {
  const certificate = await fetchPublicCertificate(entityId);
  if (!certificate) {
    return buildMetadata({
      title: 'Certificate not found',
      description:
        'This certificate does not exist or has been revoked by its issuer.',
      path: publicCertificatePath(entityId),
      index: false,
    });
  }
  const { title, description } = certificateSeoText(certificate);
  const metadata = await buildMetadata({
    title,
    description,
    path: publicCertificatePath(certificate.entityId),
    index: true,
    type: 'website',
  });
  if (metadata.openGraph) delete metadata.openGraph.images;
  if (metadata.twitter) delete metadata.twitter.images;
  return metadata;
}

/**
 * schema.org data for the certificate: the credential, held by the recipient
 * (`Person.hasCredential`) when the certificate names one.
 */
export async function certificateJsonLd(certificate: PublicCertificate) {
  const { recipient, itemName, certificateTitle, title, description } =
    certificateSeoText(certificate);
  const url = joinUrl(
    await getSiteUrl(),
    publicCertificatePath(certificate.entityId),
  );
  const credential = {
    '@type': 'EducationalOccupationalCredential',
    name: title,
    alternateName: certificateTitle,
    description,
    credentialCategory: 'certificate',
    identifier: certificate.entityId,
    url,
    ...(itemName && { about: { '@type': 'Course', name: itemName } }),
    ...(certificate.issuedOn && {
      dateCreated: certificate.issuedOn.replace(' ', 'T'),
    }),
  };
  return recipient
    ? {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: recipient,
        hasCredential: credential,
      }
    : { '@context': 'https://schema.org', ...credential };
}

/** "Course certificate" → ["COURSE", "CERTIFICATE"]; one word stays one line. */
export const sealLines = (label: string) => {
  const words = label.trim().toUpperCase().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return words;
  return [words.slice(0, -1).join(' '), words[words.length - 1]];
};
