import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';

import {
  resetPlatformPermissionRequestsForTests,
  usePlatformPermissionsOnDemand,
} from '../use-platform-permissions-on-demand';

const dispatch = vi.fn();
const request = vi.fn();

vi.mock('@/lib/hooks', () => ({ useAppDispatch: () => dispatch }));

vi.mock('@iblai/iblai-js/data-layer', () => ({
  useGetRbacPermissionsMutation: () => [request],
}));

vi.mock('@/features/rbac/rbac-slice', () => ({
  updateRbacPermissions: (payload: unknown) => ({ type: 'update', payload }),
  markPlatformPermissionsLoaded: () => ({ type: 'loaded' }),
}));

const answer = (result: Promise<unknown>) =>
  request.mockReturnValue({ unwrap: () => result });

describe('usePlatformPermissionsOnDemand', () => {
  beforeEach(() => {
    resetPlatformPermissionRequestsForTests();
    dispatch.mockReset();
    request.mockReset();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('loads the platform permissions and marks them loaded', async () => {
    const grants = { platforms: { acme: { can_invite: true } } };
    answer(Promise.resolve(grants));
    renderHook(() => usePlatformPermissionsOnDemand('acme', true));

    await waitFor(() =>
      expect(dispatch).toHaveBeenCalledWith({ type: 'loaded' }),
    );
    expect(request).toHaveBeenCalledWith({
      requestBody: {
        platform_key: 'acme',
        resources: [
          '/platforms/acme/',
          '/groups/',
          '/roles/',
          '/policies/',
          '/usergroups/',
          '/watchedgroups/',
        ],
      },
    });
    expect(dispatch.mock.calls.map(([action]) => action)).toEqual([
      { type: 'update', payload: grants },
      { type: 'loaded' },
    ]);
  });

  it('marks them loaded when the request fails, so the link is refused', async () => {
    answer(Promise.reject(new Error('500')));
    renderHook(() => usePlatformPermissionsOnDemand('acme', true));

    await waitFor(() =>
      expect(dispatch).toHaveBeenCalledWith({ type: 'loaded' }),
    );
    expect(dispatch).toHaveBeenCalledTimes(1);
  });

  it('asks once per tenant however many callers run it', async () => {
    answer(Promise.resolve({}));
    renderHook(() => usePlatformPermissionsOnDemand('acme', true));
    renderHook(() => usePlatformPermissionsOnDemand('acme', true));

    await waitFor(() => expect(dispatch).toHaveBeenCalledTimes(2));
    expect(request).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['disabled', 'acme', false],
    ['without a tenant', undefined, true],
  ])('asks for nothing when %s', (_, tenantKey, enabled) => {
    renderHook(() => usePlatformPermissionsOnDemand(tenantKey, enabled));
    expect(request).not.toHaveBeenCalled();
  });
});
