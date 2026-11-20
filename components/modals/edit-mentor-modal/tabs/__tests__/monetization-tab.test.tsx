import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const mockUseParams = vi.fn();
const mockUseUsername = vi.fn();
const mockGetMentorId = vi.fn();
const mockUseGetMentorSettingsQuery = vi.fn();

vi.mock('next/navigation', () => ({
  useParams: () => mockUseParams(),
}));

vi.mock('@/hooks/use-user', () => ({
  useUsername: () => mockUseUsername(),
}));

vi.mock('@/hooks/user-navigate', () => ({
  useNavigate: () => ({
    getMentorId: () => mockGetMentorId(),
  }),
}));

vi.mock('@/lib/config', () => ({
  config: { authUrl: () => 'https://auth.example.com' },
}));

vi.mock('@iblai/iblai-js/data-layer', () => ({
  useGetMentorSettingsQuery: (...args: unknown[]) =>
    mockUseGetMentorSettingsQuery(...args),
}));

vi.mock('@iblai/iblai-js/web-containers', () => ({
  ItemMonetization: vi.fn(
    ({ platformKey, authURL, itemType, itemId, itemName }) => (
      <div data-testid="item-monetization">
        {[platformKey, authURL, itemType, itemId, itemName].join('|')}
      </div>
    ),
  ),
}));

import { MonetizationTab } from '../monetization-tab';

describe('MonetizationTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseParams.mockReturnValue({
      tenantKey: 'test-tenant',
      mentorId: 'url-mentor',
    });
    mockUseUsername.mockReturnValue('testuser');
    mockGetMentorId.mockReturnValue('modal-mentor');
    mockUseGetMentorSettingsQuery.mockReturnValue({
      data: { mentor_name: 'Classroom Assistant' },
    });
  });

  it('renders the header with title and description', () => {
    render(<MonetizationTab />);
    expect(screen.getByText('Monetization')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Put this agent behind a paywall and manage its prices.',
      ),
    ).toBeInTheDocument();
  });

  it('monetizes the modal agent with the auth URL and its name', () => {
    render(<MonetizationTab />);
    expect(screen.getByTestId('item-monetization')).toHaveTextContent(
      'test-tenant|https://auth.example.com|agent|modal-mentor|Classroom Assistant',
    );
    expect(mockUseGetMentorSettingsQuery).toHaveBeenCalledWith(
      expect.objectContaining({ mentor: 'modal-mentor', org: 'test-tenant' }),
      expect.objectContaining({ skip: false }),
    );
  });

  it('falls back to the route agent when the modal has none', () => {
    mockGetMentorId.mockReturnValue(undefined);
    render(<MonetizationTab />);
    expect(screen.getByTestId('item-monetization')).toHaveTextContent(
      '|agent|url-mentor|',
    );
  });

  it('renders nothing without a tenant', () => {
    mockUseParams.mockReturnValue({
      tenantKey: undefined,
      mentorId: 'url-mentor',
    });
    const { container } = render(<MonetizationTab />);
    expect(container).toBeEmptyDOMElement();
  });
});
