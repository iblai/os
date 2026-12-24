import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockIsGuest = vi.fn();
const mockSignInAgain = vi.fn();

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));
vi.mock('@iblai/iblai-js/web-utils', () => ({
  AUTH_TOKENS_UPDATED_EVENT: 'tokens-updated',
}));
vi.mock('@/lib/host-session-refresh', () => ({
  isGuestAfterExpiredSignIn: () => mockIsGuest(),
}));
vi.mock('@/lib/sign-in-again', () => ({
  signInAgain: () => mockSignInAgain(),
}));

import { GuestNotice } from '../guest-notice';

describe('GuestNotice', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows nothing to anyone else', () => {
    mockIsGuest.mockReturnValue(false);
    const { container } = render(<GuestNotice />);

    expect(container).toBeEmptyDOMElement();
  });

  it('says the person is a guest and offers one way to sign in', () => {
    mockIsGuest.mockReturnValue(true);
    render(<GuestNotice />);

    expect(screen.getByRole('status')).toHaveTextContent('chattingAsGuest');
    fireEvent.click(screen.getByRole('button', { name: 'signIn' }));
    expect(mockSignInAgain).toHaveBeenCalledTimes(1);
  });

  it('goes away once the person is signed in again', () => {
    mockIsGuest.mockReturnValue(true);
    render(<GuestNotice />);

    mockIsGuest.mockReturnValue(false);
    act(() => void window.dispatchEvent(new Event('tokens-updated')));

    expect(screen.queryByRole('status')).toBeNull();
  });
});
