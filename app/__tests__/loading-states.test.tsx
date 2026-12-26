import type { ComponentType } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const { hideInitialLoader } = vi.hoisted(() => ({
  hideInitialLoader: vi.fn(),
}));
vi.mock('@/lib/initial-loader', () => ({ hideInitialLoader }));

// Static imports on purpose: the SDK barrel takes ~12s to load under the full
// coverage run. Imported inside a test it ran past the 15s timeout, and the
// late render left a second status region that failed the next test.
import RootLoading from '../loading';
import Home from '../page';
import SsoLoginLoading from '../sso-login/loading';
import CreateMentorLoading from '../create-mentor/loading';

const routes: Array<[string, ComponentType]> = [
  ['app/loading.tsx', RootLoading],
  ['app/page.tsx', Home],
  ['app/sso-login/loading.tsx', SsoLoginLoading],
  ['app/create-mentor/loading.tsx', CreateMentorLoading],
];

describe('full-page loading states', () => {
  beforeEach(() => {
    hideInitialLoader.mockClear();
  });

  it.each(routes)('%s shows the workspace skyline', (_, Route) => {
    const { container } = render(<Route />);

    expect(screen.getByRole('status')).toHaveAccessibleName(
      'Loading your workspace…',
    );
    expect(container.querySelectorAll('rect.wl-building')).toHaveLength(7);
    expect(container.querySelector('.animate-spin')).toBeNull();
  });

  // `/` only redirects to the tenant's agent; the layout's #initial-loader
  // cover already shows the same skyline, so hiding it here would swap one
  // identical loader for another. The destination page hides the cover.
  it('app/page.tsx leaves the pre-hydration cover up while it redirects', () => {
    render(<Home />);

    expect(hideInitialLoader).not.toHaveBeenCalled();
  });
});
