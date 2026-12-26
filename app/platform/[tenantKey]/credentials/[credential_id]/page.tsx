'use client';

import { useParams } from 'next/navigation';
import { useTenantLogo } from '@iblai/iblai-js/web-containers';

import { PublicCertificate } from '@/components/certificates/public-certificate';
import { config } from '@/lib/config';

// Prevent static generation - this page uses browser APIs
export const dynamic = 'force-dynamic';

/** An issued certificate, inside the app for people signed in here. */
export default function IssuedCertificatePage() {
  const params = useParams<{ tenantKey: string; credential_id: string }>();
  const entityId = decodeURIComponent(params.credential_id ?? '');
  const logo = useTenantLogo(params.tenantKey ?? '', config.dmUrl());

  return <PublicCertificate entityId={entityId} logo={logo} inApp />;
}
