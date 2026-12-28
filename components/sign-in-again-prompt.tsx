'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { X } from 'lucide-react';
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
  getContinueAsGuest,
  isSignInRequired,
  subscribeSignInRequired,
} from '@/lib/auth-recovery-lock';
import { hideInitialLoader } from '@/lib/initial-loader';
import { handOffSignIn, signInAgain } from '@/lib/sign-in-again';

/**
 * Shown when the embedding page never answered our request for new tokens, or
 * answered with the same ones. It closes on its own when new tokens arrive.
 * On an agent that opens for anyone it can also be closed, to chat as a guest.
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
  const continueAsGuest = useSyncExternalStore(
    subscribeSignInRequired,
    getContinueAsGuest,
    () => null,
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
    <AlertDialog open onOpenChange={(open) => !open && continueAsGuest?.()}>
      <AlertDialogContent
        data-testid="sign-in-again-prompt"
        className="max-w-md"
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{t('title')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t(continueAsGuest ? 'descriptionOrGuest' : 'description')}
          </AlertDialogDescription>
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
        {continueAsGuest && (
          <button
            type="button"
            aria-label={t('close')}
            onClick={continueAsGuest}
            className="ring-offset-background focus:ring-ring absolute top-4 right-4 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-none"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
