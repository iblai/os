import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AppLoader } from '../app-loader';

describe('AppLoader', () => {
  it('renders the SDK skyline as one named status region', () => {
    render(<AppLoader />);

    const statuses = screen.getAllByRole('status');
    expect(statuses).toHaveLength(1);
    expect(statuses[0]).toHaveAccessibleName('Loading your workspace…');
    expect(statuses[0]).toHaveAttribute('data-testid', 'workspace-loader');
  });

  it('draws the buildings in an svg hidden from screen readers, with no visible text', () => {
    const { container } = render(<AppLoader />);

    const status = screen.getByRole('status');
    expect(status.childNodes).toHaveLength(1);
    expect(status.firstElementChild?.tagName.toLowerCase()).toBe('svg');
    expect(status.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelectorAll('rect.wl-building')).toHaveLength(7);
    expect(container.querySelector('rect[fill="#2b7fff"]')).not.toBeNull();
  });

  it('fills the viewport so the skyline is centred on a blank screen', () => {
    render(<AppLoader />);

    expect(screen.getByRole('status')).toHaveClass(
      'h-dvh',
      'w-full',
      'items-center',
      'justify-center',
    );
  });
});
