import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const mockUseParams = vi.fn();
const mockGetMentorId = vi.fn();

vi.mock('next/navigation', () => ({
  useParams: () => mockUseParams(),
}));

vi.mock('@/hooks/user-navigate', () => ({
  useNavigate: () => ({
    getMentorId: () => mockGetMentorId(),
  }),
}));

vi.mock('@iblai/iblai-js/web-containers', () => ({
  AnalyticsFinancialStats: vi.fn(
    ({ tenantKey, mentorId, selectedMentorId }) => (
      <div data-testid="analytics-financial-stats">
        {[tenantKey, mentorId, selectedMentorId].join('|')}
      </div>
    ),
  ),
}));

import { CostTab } from '../cost-tab';

describe('CostTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseParams.mockReturnValue({
      tenantKey: 'test-tenant',
      mentorId: 'url-mentor',
    });
    mockGetMentorId.mockReturnValue('modal-mentor');
  });

  it('renders the header with title and description', () => {
    render(<CostTab />);
    expect(screen.getByText('Cost')).toBeInTheDocument();
    expect(
      screen.getByText('Track spend, token usage and traces for this agent.'),
    ).toBeInTheDocument();
  });

  it('renders the Costs analytics scoped to the modal agent', () => {
    render(<CostTab />);
    expect(screen.getByTestId('analytics-financial-stats')).toHaveTextContent(
      'test-tenant|modal-mentor|modal-mentor',
    );
  });

  it('falls back to the route agent when the modal has none', () => {
    mockGetMentorId.mockReturnValue(undefined);
    render(<CostTab />);
    expect(screen.getByTestId('analytics-financial-stats')).toHaveTextContent(
      'test-tenant|url-mentor|url-mentor',
    );
  });

  it('renders nothing without a tenant', () => {
    mockUseParams.mockReturnValue({
      tenantKey: undefined,
      mentorId: 'url-mentor',
    });
    const { container } = render(<CostTab />);
    expect(container).toBeEmptyDOMElement();
  });
});
