import { renderCertificateSocialImage } from '@/lib/certificate-social-image';

export const dynamic = 'force-dynamic';
export const alt = 'Certificate';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image({
  params,
}: {
  params: Promise<{ credential_id: string }>;
}) {
  return renderCertificateSocialImage(
    decodeURIComponent((await params).credential_id),
  );
}
