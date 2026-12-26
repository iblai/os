'use client';

import { useEffect } from 'react';
import { useGetRbacPermissionsMutation } from '@iblai/iblai-js/data-layer';

import {
  markPlatformPermissionsLoaded,
  updateRbacPermissions,
} from '@/features/rbac/rbac-slice';
import { useAppDispatch } from '@/lib/hooks';

// Every `useNavigate` caller runs the link gate, so the request is shared.
const requested = new Set<string>();

export function resetPlatformPermissionRequestsForTests() {
  requested.clear();
}

/**
 * TenantProvider skips the platform permissions request on some paths (a
 * tenant with an active mentor domain, among others), so a link that needs
 * them asks itself rather than wait for an answer that may never come.
 * Same resources as the SDK's `loadPlatformPermissions`.
 */
export function usePlatformPermissionsOnDemand(
  tenantKey: string | undefined,
  enabled: boolean,
) {
  const dispatch = useAppDispatch();
  const [getRbacPermissions] = useGetRbacPermissionsMutation();

  useEffect(() => {
    if (!enabled || !tenantKey || requested.has(tenantKey)) return;
    requested.add(tenantKey);
    (async () => {
      try {
        const permissions = await getRbacPermissions({
          requestBody: {
            platform_key: tenantKey,
            resources: [
              `/platforms/${tenantKey}/`,
              '/groups/',
              '/roles/',
              '/policies/',
              '/usergroups/',
              '/watchedgroups/',
            ],
          },
        }).unwrap();
        dispatch(updateRbacPermissions({ ...permissions }));
      } catch (error) {
        console.error('failed to load platform permissions', error);
      }
      // Failure is still an answer: the link is refused, not left waiting.
      dispatch(markPlatformPermissionsLoaded());
    })();
  }, [enabled, tenantKey, getRbacPermissions, dispatch]);
}
