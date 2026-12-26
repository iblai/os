import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';

import { SpendCapsTab } from './spend-caps-tab';

// ============================================================================
// MOCKS
// ============================================================================

const mockUseParams = vi.fn();
const mockGetMentorId = vi.fn();
const mockUseCurrentTenant = vi.fn();
const mockCheckRbacPermission = vi.fn();
const mockUseGetMentorSettingsQuery = vi.fn();
const mockAgentSpendCapsTab = vi.fn();

vi.mock('next/navigation', () => ({
  useParams: () => mockUseParams(),
}));

vi.mock('@/hooks/user-navigate', () => ({
  useNavigate: () => ({
    getMentorId: mockGetMentorId,
  }),
}));

vi.mock('@/hooks/use-user', () => ({
  useUsername: () => 'testuser',
  useCurrentTenant: () => mockUseCurrentTenant(),
}));

vi.mock('@/lib/hooks', () => ({
  useAppSelector: () => ({ rbac: true }),
}));

vi.mock('@/features/rbac/rbac-slice', () => ({
  selectRbacPermissions: vi.fn(),
}));

vi.mock('@/hoc/withPermissions', () => ({
  checkRbacPermission: (...args: unknown[]) => mockCheckRbacPermission(...args),
}));

vi.mock('@/lib/config', () => ({
  config: { authUrl: () => 'https://auth.example.com' },
}));

vi.mock('@iblai/iblai-js/data-layer', () => ({
  useGetMentorSettingsQuery: (...args: unknown[]) =>
    mockUseGetMentorSettingsQuery(...args),
}));

// SpendCapsTab imports from `@iblai/iblai-js/web-containers/next` (the
// Next-only entry — that's where AgentSpendCapsTab is actually exported).
// Vitest keys mocks by module specifier, so we mock the exact path the
// source uses.
vi.mock('@iblai/iblai-js/web-containers/next', () => ({
  AgentSpendCapsTab: (props: any) => {
    mockAgentSpendCapsTab(props);
    return (
      <div
        data-testid="agent-spend-caps-tab"
        data-tenant-key={props.tenantKey}
        data-mentor-id={props.mentorId}
      >
        AgentSpendCapsTab
      </div>
    );
  },
}));

const tabProps = () =>
  mockAgentSpendCapsTab.mock.calls.at(-1)![0] as Record<string, any>;

// ============================================================================
// TESTS
// ============================================================================

describe('SpendCapsTab', () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();

    mockUseParams.mockReturnValue({
      tenantKey: 'test-tenant',
      mentorId: 'test-mentor',
    });
    mockGetMentorId.mockReturnValue(null);
    mockUseCurrentTenant.mockReturnValue({
      currentTenant: { key: 'test-tenant', enable_monetization: true },
    });
    mockCheckRbacPermission.mockReturnValue(true);
    mockUseGetMentorSettingsQuery.mockReturnValue({
      data: { mentor_id: 42, mentor_name: 'Test Agent' },
    });
  });

  afterEach(() => {
    cleanup();
  });

  describe('Rendering', () => {
    it('forwards tenantKey and mentorId from URL params to AgentSpendCapsTab', () => {
      render(<SpendCapsTab />);

      const agent = screen.getByTestId('agent-spend-caps-tab');
      expect(agent).toHaveAttribute('data-tenant-key', 'test-tenant');
      expect(agent).toHaveAttribute('data-mentor-id', 'test-mentor');
    });
  });

  describe('Costs section gate', () => {
    it('enables Costs when the user may view analytics for this agent', () => {
      render(<SpendCapsTab />);
      expect(tabProps().showCosts).toBe(true);
      expect(mockCheckRbacPermission).toHaveBeenCalledWith(
        expect.anything(),
        '/mentors/42/#view_analytics',
      );
    });

    it('withholds Costs when view_analytics is denied', () => {
      mockCheckRbacPermission.mockImplementation(
        (_perms: unknown, resource: string) =>
          !resource.includes('view_analytics'),
      );
      render(<SpendCapsTab />);
      expect(tabProps().showCosts).toBe(false);
    });

    it('withholds Costs until the agent settings (and its RBAC id) have loaded', () => {
      mockUseGetMentorSettingsQuery.mockReturnValue({ data: undefined });
      render(<SpendCapsTab />);
      expect(tabProps().showCosts).toBe(false);
    });
  });

  describe('Monetization section gate', () => {
    it('enables Monetization with the auth URL and agent name when the tenant sells and the user can sell', () => {
      render(<SpendCapsTab />);
      expect(tabProps().monetization).toEqual({
        authURL: 'https://auth.example.com',
        itemName: 'Test Agent',
      });
      expect(mockCheckRbacPermission).toHaveBeenCalledWith(
        expect.anything(),
        '/platforms/test-tenant/#can_sell_items',
      );
    });

    it('withholds Monetization when the tenant has monetization off', () => {
      mockUseCurrentTenant.mockReturnValue({
        currentTenant: { key: 'test-tenant', enable_monetization: false },
      });
      render(<SpendCapsTab />);
      expect(tabProps().monetization).toBeUndefined();
    });

    it('withholds Monetization when can_sell_items is denied', () => {
      mockCheckRbacPermission.mockImplementation(
        (_perms: unknown, resource: string) =>
          !resource.includes('can_sell_items'),
      );
      render(<SpendCapsTab />);
      expect(tabProps().monetization).toBeUndefined();
      expect(tabProps().showCosts).toBe(true);
    });
  });

  describe('Active mentor id resolution', () => {
    it('prefers getMentorId() from navigate hook when provided', () => {
      mockGetMentorId.mockReturnValue('nav-mentor-xyz');

      render(<SpendCapsTab />);

      expect(tabProps()).toEqual(
        expect.objectContaining({
          tenantKey: 'test-tenant',
          mentorId: 'nav-mentor-xyz',
        }),
      );
      expect(mockUseGetMentorSettingsQuery).toHaveBeenCalledWith(
        expect.objectContaining({ mentor: 'nav-mentor-xyz' }),
        expect.objectContaining({ skip: false }),
      );
    });

    it('falls back to params.mentorId when getMentorId() returns null', () => {
      mockGetMentorId.mockReturnValue(null);

      render(<SpendCapsTab />);

      expect(tabProps()).toEqual(
        expect.objectContaining({
          tenantKey: 'test-tenant',
          mentorId: 'test-mentor',
        }),
      );
    });
  });

  describe('Guard clauses', () => {
    it('renders nothing when tenantKey is missing', () => {
      mockUseParams.mockReturnValue({
        tenantKey: undefined,
        mentorId: 'test-mentor',
      });

      const { container } = render(<SpendCapsTab />);

      expect(container.firstChild).toBeNull();
      expect(mockAgentSpendCapsTab).not.toHaveBeenCalled();
    });

    it('renders nothing when both mentorId and getMentorId() are missing', () => {
      mockUseParams.mockReturnValue({
        tenantKey: 'test-tenant',
        mentorId: undefined,
      });
      mockGetMentorId.mockReturnValue(null);

      const { container } = render(<SpendCapsTab />);

      expect(container.firstChild).toBeNull();
      expect(mockAgentSpendCapsTab).not.toHaveBeenCalled();
    });

    it('renders the tab when getMentorId() provides an id but params.mentorId is missing', () => {
      mockUseParams.mockReturnValue({
        tenantKey: 'test-tenant',
        mentorId: undefined,
      });
      mockGetMentorId.mockReturnValue('nav-mentor-xyz');

      render(<SpendCapsTab />);

      expect(screen.getByTestId('agent-spend-caps-tab')).toBeInTheDocument();
    });
  });
});
