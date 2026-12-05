import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const useParams = vi.fn();
const useUsername = vi.fn();
const useGetMentorPublicSettingsQuery = vi.fn();

vi.mock('next/navigation', () => ({ useParams: () => useParams() }));
vi.mock('@/hooks/use-user', () => ({ useUsername: () => useUsername() }));
vi.mock('@iblai/iblai-js/data-layer', () => ({
  useGetMentorPublicSettingsQuery: (...args: unknown[]) =>
    useGetMentorPublicSettingsQuery(...args),
}));

import { useClientToolsEnabled } from '@/hooks/use-client-tools-enabled';

const settings = (data: unknown, isLoading = false) =>
  useGetMentorPublicSettingsQuery.mockReturnValue({ data, isLoading });

describe('useClientToolsEnabled', () => {
  const enabled = () =>
    renderHook(() => useClientToolsEnabled()).result.current;

  beforeEach(() => {
    vi.clearAllMocks();
    useParams.mockReturnValue({ mentorId: 'agent-1', tenantKey: 'acme' });
    useUsername.mockReturnValue('alice');
  });

  it('allows a turn to carry tools when the agent flag is on', () => {
    settings({ can_use_tools: true, enable_client_tools: true });
    expect(enabled()).toBe(true);
  });

  // This used to assert the opposite, on the grounds that `can_use_tools` gates
  // Cowork rather than client tools. The backend disagrees: journey 34's
  // workflow agent has the flag on and tools off, and a turn offering client
  // tools comes back "Client tools are not supported for this agent's
  // configuration" — the person gets that instead of a reply.
  it('refuses when the agent cannot use tools at all', () => {
    settings({ can_use_tools: false, enable_client_tools: true });
    expect(enabled()).toBe(false);
  });

  it('refuses when the agent has the flag off', () => {
    settings({ can_use_tools: true, enable_client_tools: false });
    expect(enabled()).toBe(false);
  });

  it('refuses while the settings have not arrived', () => {
    settings(undefined, true);
    expect(enabled()).toBe(false);
  });

  it('asks with the mentor page’s own arguments so the cache is shared', () => {
    renderHook(() => useClientToolsEnabled());
    expect(useGetMentorPublicSettingsQuery).toHaveBeenCalledWith(
      { mentor: 'agent-1', org: 'acme', userId: 'alice' },
      { skip: false },
    );
  });

  // A `mentor: undefined` request would be sent from every non-mentor route.
  it('skips the request until the route has both ids', () => {
    useParams.mockReturnValue({});
    renderHook(() => useClientToolsEnabled());
    expect(useGetMentorPublicSettingsQuery).toHaveBeenCalledWith(
      expect.anything(),
      { skip: true },
    );
  });

  it('asks as the anonymous user when nobody is signed in', () => {
    useUsername.mockReturnValue(null);
    renderHook(() => useClientToolsEnabled());
    expect(useGetMentorPublicSettingsQuery).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'anonymous' }),
      { skip: false },
    );
  });

  it('skips the request on a route with no params at all', () => {
    useParams.mockReturnValue(undefined);
    renderHook(() => useClientToolsEnabled());
    expect(useGetMentorPublicSettingsQuery).toHaveBeenCalledWith(
      expect.anything(),
      { skip: true },
    );
  });
});
