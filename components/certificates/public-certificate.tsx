'use client';

import { useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { PublicCertificate as CertificatePage } from '@iblai/iblai-js/web-containers';

import { inAppCertificatePath } from '@/lib/certificates';
import { config } from '@/lib/config';
import { hideInitialLoader } from '@/lib/initial-loader';

/**
 * The SDK's certificate page on this app's routes: a visitor sees it as a page
 * of its own; someone signed in here is sent to the same certificate inside
 * the app (`/platform/<tenant>/credentials/<id>`), where it renders `inApp`.
 */
export function PublicCertificate({
  entityId,
  logo,
  platformName,
  inApp = false,
}: {
  entityId: string;
  logo?: string | null;
  platformName?: string | null;
  inApp?: boolean;
}) {
  const router = useRouter();
  // The app's boot overlay stays up until a page says so; this one has no provider chain to do it.
  useEffect(() => {
    hideInitialLoader();
  }, []);
  const inAppHref = useCallback(
    (tenant: string) => inAppCertificatePath(tenant, entityId),
    [entityId],
  );
  const onNavigate = useCallback(
    (href: string) => router.replace(href),
    [router],
  );

  return (
    <CertificatePage
      entityId={entityId}
      apiBaseUrl={config.dmUrl()}
      logo={logo}
      platformName={platformName}
      lmsUrl={config.skillsUrl()}
      inApp={inApp}
      inAppHref={inAppHref}
      onNavigate={onNavigate}
    />
  );
}
