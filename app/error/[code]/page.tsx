'use client';

import { memo, useEffect } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { config } from '@/lib/config';
import { customErrorMessages } from '@/lib/error';
import { hideInitialLoader } from '@/lib/initial-loader';
import { useTenantObjectMetadata } from '@/hooks/use-tenant-object-metadata';

import { ErrorPage as SharedErrorPage } from '@iblai/iblai-js/web-containers/next';

// The shared page reports to Sentry each time it renders, so it renders only
// when what it shows changes. The SDK's ClientErrorPage is not used: it first
// renders, and reports, the default "Page Not Found" text, then the real one.
const ErrorPageOnce = memo(SharedErrorPage);

export default function ErrorPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  // Contact Support should reach whoever can act: for a tenant that set its own
  // address, that is them, not ibl.ai.
  const metadata = useTenantObjectMetadata();

  const code = params.code as string;
  const errorType = searchParams.get('errorType');
  const embed = searchParams.get('embed');
  const isEmbedMode = embed === 'true';

  const errorData = errorType
    ? customErrorMessages[errorType as keyof typeof customErrorMessages]
    : undefined;

  useEffect(() => {
    hideInitialLoader();
  }, []);

  return (
    <ErrorPageOnce
      errorCode={code}
      customTitle={errorData?.header}
      customDescription={errorData?.message}
      showHomeButton={!isEmbedMode}
      supportEmail={metadata?.support_email || config.supportEmail()}
    />
  );
}
