'use client';

import { useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { AUTH_TOKENS_UPDATED_EVENT } from '@iblai/iblai-js/web-utils';
import { LoginRequiredBanner } from '@/components/login-required-banner';
import { isGuestAfterExpiredSignIn } from '@/lib/host-session-refresh';
import { signInAgain } from '@/lib/sign-in-again';

function subscribe(onChange: () => void): () => void {
  window.addEventListener(AUTH_TOKENS_UPDATED_EVENT, onChange);
  return () => window.removeEventListener(AUTH_TOKENS_UPDATED_EVENT, onChange);
}

/**
 * Shown in an embedded chat that dropped an expired sign-in and went on as a
 * guest: the embed has no other sign-in control, so this is the way back.
 */
export function GuestNotice() {
  const t = useTranslations('signInAgainPrompt');
  const guest = useSyncExternalStore(
    subscribe,
    isGuestAfterExpiredSignIn,
    () => false,
  );

  if (!guest) return null;

  return (
    <div data-testid="signed-out-notice" className="mb-3">
      <LoginRequiredBanner
        message={t('chattingAsGuest')}
        actionLabel={t('signIn')}
        onAction={signInAgain}
      />
    </div>
  );
}
