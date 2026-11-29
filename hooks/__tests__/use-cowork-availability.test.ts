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

import { useCoworkAvailability } from '@/hooks/use-cowork-availability';

const settings = (data: unknown, isLoading = false) =>
  useGetMentorPublicSettingsQuery.mockReturnValue({ data, isLoading });

const blocker = () =>
  renderHook(() => useCoworkAvailability()).result.current.blocker;

describe('useCoworkAvailability', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useParams.mockReturnValue({ mentorId: 'agent-1', tenantKey: 'acme' });
    useUsername.mockReturnValue('alice');
    settings({ can_use_tools: true, enable_client_tools: true });
  });

  it('clears the way when the agent allows tools on the device', () => {
    expect(blocker()).toBeNull();
  });

  it('blocks when the agent has the flag off', () => {
    settings({ can_use_tools: true, enable_client_tools: false });
    expect(blocker()).toBe('flag_off');
  });

  it('blocks when the agent cannot call tools at all', () => {
    settings({ can_use_tools: false, enable_client_tools: true });
    expect(blocker()).toBe('no_tool_support');
  });

  it('reports the agent configuration ahead of the flag when both are off', () => {
    settings({ can_use_tools: false, enable_client_tools: false });
    expect(blocker()).toBe('no_tool_support');
  });

  it.each([undefined, 'anonymous'])(
    'blocks a caller signed in as %s',
    (name) => {
      useUsername.mockReturnValue(name);
      expect(blocker()).toBe('signed_out');
    },
  );

  // Starting a run the backend would refuse is worse than a pill that turns on
  // a moment late, so an unanswered query is a blocker, not a pass.
  it('stays blocked while the settings are still loading', () => {
    settings(undefined, true);
    const { result } = renderHook(() => useCoworkAvailability());
    expect(result.current.blocker).toBe('flag_off');
    expect(result.current.isLoading).toBe(true);
  });

  it('asks with the mentor page’s own arguments so the cache is shared', () => {
    renderHook(() => useCoworkAvailability());
    expect(useGetMentorPublicSettingsQuery).toHaveBeenCalledWith(
      { mentor: 'agent-1', org: 'acme', userId: 'alice' },
      { skip: false },
    );
  });

  it('skips the request until the route has both ids', () => {
    useParams.mockReturnValue({});
    renderHook(() => useCoworkAvailability());
    expect(useGetMentorPublicSettingsQuery).toHaveBeenCalledWith(
      expect.anything(),
      {
        skip: true,
      },
    );
  });
});
