import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

const mockSignInAgain = vi.fn();
const mockHandOffSignIn = vi.fn();
vi.mock('@/lib/sign-in-again', () => ({
  signInAgain: () => mockSignInAgain(),
  handOffSignIn: () => mockHandOffSignIn(),
}));

import { clearSignInRequired, requireSignIn } from '@/lib/auth-recovery-lock';
import { SignInAgainPrompt } from '../sign-in-again-prompt';

beforeEach(() => {
  vi.clearAllMocks();
  clearSignInRequired();
});

afterEach(() => {
  document.getElementById('initial-loader')?.remove();
});

describe('SignInAgainPrompt', () => {
  it('shows nothing while the sign-in still works', () => {
    render(<SignInAgainPrompt />);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('asks to sign in again, with one button, once the sign-in has expired', () => {
    render(<SignInAgainPrompt />);
    act(() => requireSignIn());

    const dialog = screen.getByRole('alertdialog', { name: 'title' });
    expect(dialog).toHaveTextContent('description');
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'signIn' })).toBeInTheDocument();
  });

  it('cannot be closed when the agent needs a sign-in', async () => {
    render(<SignInAgainPrompt />);
    act(() => requireSignIn());

    await userEvent.keyboard('{Escape}');

    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'close' })).toBeNull();
  });

  it.each([
    [
      'the X',
      () => userEvent.click(screen.getByRole('button', { name: 'close' })),
    ],
    ['Escape', () => userEvent.keyboard('{Escape}')],
  ])(
    'goes on as a guest from %s when the agent allows it',
    async (_, close) => {
      const asGuest = vi.fn();
      render(<SignInAgainPrompt />);
      act(() => requireSignIn(asGuest));
      expect(screen.getByRole('alertdialog')).toHaveTextContent(
        'descriptionOrGuest',
      );

      await close();

      expect(asGuest).toHaveBeenCalledTimes(1);
      expect(mockSignInAgain).not.toHaveBeenCalled();
    },
  );

  // The agent's settings can arrive after the prompt is already up.
  it('can be closed once the agent turns out to be open to guests', async () => {
    const asGuest = vi.fn();
    render(<SignInAgainPrompt />);
    act(() => requireSignIn());
    act(() => requireSignIn(asGuest));

    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      'descriptionOrGuest',
    );
    await userEvent.click(screen.getByRole('button', { name: 'close' }));
    expect(asGuest).toHaveBeenCalledTimes(1);
  });

  it('can no longer be closed once the agent needs a sign-in', () => {
    render(<SignInAgainPrompt />);
    act(() => requireSignIn(vi.fn()));
    act(() => requireSignIn());

    expect(screen.queryByRole('button', { name: 'close' })).toBeNull();
  });

  it('starts the sign-in from its one button', async () => {
    render(<SignInAgainPrompt />);
    act(() => requireSignIn());

    await userEvent.click(screen.getByRole('button', { name: 'signIn' }));

    expect(mockSignInAgain).toHaveBeenCalledTimes(1);
  });

  it('finishes a sign-in window when it loads in one', () => {
    render(<SignInAgainPrompt />);
    expect(mockHandOffSignIn).toHaveBeenCalledTimes(1);
  });

  it('lifts the startup loader so the dialog is not hidden under it', () => {
    const loader = document.createElement('div');
    loader.id = 'initial-loader';
    document.body.append(loader);
    render(<SignInAgainPrompt />);
    expect(loader).not.toHaveClass('hidden');

    act(() => requireSignIn());

    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(loader).toHaveClass('hidden');
  });

  it('closes on its own when new tokens arrive late', () => {
    render(<SignInAgainPrompt />);
    act(() => requireSignIn());
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();

    act(() => clearSignInRequired());
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  // The server knows nothing of this tab's sign-in, so the first paint never
  // shows the dialog and hydration matches.
  it('renders nothing on the server, even with the sign-in expired', () => {
    requireSignIn();
    expect(renderToString(<SignInAgainPrompt />)).not.toContain('signIn');
  });
});
