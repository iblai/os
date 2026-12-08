import {
  PublicCertificatePage,
  certificatePageMetadata,
} from '@/components/certificates/public-certificate-page';

// Anyone with the link can open it, so it is served fresh per request.
export const dynamic = 'force-dynamic';

export const generateMetadata = certificatePageMetadata;

export default PublicCertificatePage;
