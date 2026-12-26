'use client';

import React, { Suspense, useEffect } from 'react';
import { SsoLogin as SsoLoginComponent } from '@iblai/iblai-js/web-containers/next';
import { AppLoader } from '@/components/app-loader';
import { LOCAL_STORAGE_KEYS } from '@/lib/constants';
import { hideInitialLoader } from '@/lib/initial-loader';
import { resolveSsoRedirectPath } from '@/lib/sso-redirect';

// Prevent static generation - this page uses browser APIs
export const dynamic = 'force-dynamic';

function SsoLoginCompleteContent() {
  return (
    <SsoLoginComponent
      localStorageKeys={{
        CURRENT_TENANT: LOCAL_STORAGE_KEYS.CURRENT_TENANT,
        USER_DATA: LOCAL_STORAGE_KEYS.USER_DATA,
        TENANTS: LOCAL_STORAGE_KEYS.TENANTS,
        AXD_TOKEN: LOCAL_STORAGE_KEYS.AXD_TOKEN_KEY,
        AXD_TOKEN_EXPIRES: LOCAL_STORAGE_KEYS.AXD_TOKEN_KEY,
        DM_TOKEN: LOCAL_STORAGE_KEYS.DM_TOKEN_KEY,
        DM_TOKEN_EXPIRES: LOCAL_STORAGE_KEYS.DM_TOKEN_EXPIRY,
        EDX_TOKEN_KEY: LOCAL_STORAGE_KEYS.EDX_TOKEN_KEY,
      }}
      redirectPathKey="redirect-to"
      defaultRedirectPath="/"
      resolveRedirectPath={(
        redirectPath: string,
        parsedData: Record<string, string>,
      ): string =>
        // localStorage `redirect-to` wins by default; an explicit same-origin
        // `?redirect-path=` overrides it only when it carries embed context
        // (the Chrome side-panel case). See resolveSsoRedirectPath.
        resolveSsoRedirectPath(
          redirectPath,
          parsedData,
          typeof window !== 'undefined' ? window.location.search : '',
        )
      }
    />
  );
}

export default function SsoLoginComplete() {
  useEffect(() => {
    hideInitialLoader();
    // Notify other tabs/windows that the tenant switch SSO flow is complete
    if (typeof BroadcastChannel !== 'undefined') {
      const tenant = new URLSearchParams(window.location.search).get('tenant');
      const channel = new BroadcastChannel('ibl-tenant-switch');
      channel.postMessage({ type: 'TENANT_SWITCH_COMPLETE', tenant });
      channel.close();
    }
  }, []);

  // The SDK component renders nothing while it stores the session and
  // redirects, so the page would be blank: show the app loader meanwhile.
  return (
    <>
      <AppLoader />
      <Suspense fallback={null}>
        <SsoLoginCompleteContent />
      </Suspense>
    </>
  );
}
