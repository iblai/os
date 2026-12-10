'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import {
  isSignInRequired,
  subscribeSignInRequired,
} from '@/lib/auth-recovery-lock';
import { hideInitialLoader } from '@/lib/initial-loader';
import { handOffSignIn, signInAgain } from '@/lib/sign-in-again';

/**
 * Shown when the embedding page never answered our request for new tokens, or
 * answered with the same ones. It closes on its own when new tokens arrive.
 * Mounted on every page, it also finishes the sign-in window that its button
 * opens (`handOffSignIn`).
 */
export function SignInAgainPrompt() {
  const t = useTranslations('signInAgainPrompt');
  const required = useSyncExternalStore(
    subscribeSignInRequired,
    isSignInRequired,
    () => false,
  );

  useEffect(() => {
    handOffSignIn();
  }, []);

  // A sign-in that was already dead on load stops every page from loading, so
  // nothing lifts the startup loader, which sits above every dialog.
  useEffect(() => {
    if (required) hideInitialLoader();
  }, [required]);

  if (!required) return null;

  return (
    <AlertDialog open>
      <AlertDialogContent
        data-testid="sign-in-again-prompt"
        className="max-w-md"
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{t('title')}</AlertDialogTitle>
          <AlertDialogDescription>{t('description')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button
            size="sm"
            type="button"
            className="self-center sm:self-auto"
            onClick={signInAgain}
          >
            {t('signIn')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
