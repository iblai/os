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
    settings({ enable_client_tools: true });
    expect(enabled()).toBe(true);
  });

  // `can_use_tools` has no switch of its own: it is set as a side effect of
  // saving the agent, so requiring it locked every agent configured before
  // that save out of Cowork while its settings screen read on.
  it('ignores can_use_tools, which has no switch behind it', () => {
    settings({ can_use_tools: false, enable_client_tools: true });
    expect(enabled()).toBe(true);
  });

  // A workflow's own agent refuses every turn that carries client tools,
  // whatever its settings say — so it is never offered any.
  it('refuses a workflow’s own agent, which the platform will not accept', () => {
    settings({ enable_client_tools: true, mentor_slug: 'workflow-1234' });
    expect(enabled()).toBe(false);
  });

  it('allows an ordinary agent whose slug merely mentions workflows', () => {
    settings({ enable_client_tools: true, mentor_slug: 'my-workflow-helper' });
    expect(enabled()).toBe(true);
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
