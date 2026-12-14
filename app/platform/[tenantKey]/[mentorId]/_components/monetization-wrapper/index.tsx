'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useStore } from 'react-redux';
import { toast } from 'sonner';
import { PaywallModal, TopBanner } from '@iblai/iblai-js/web-containers';
import {
  SUBSCRIPTION_BANNER_PARENT_SELECTOR,
  useIsStripeActivated,
} from '@iblai/iblai-js/web-utils';
import {
  hasPurchaseReturn,
  monetizationAccessKey,
  onMonetizationAccessCheckSettled,
  onMonetizationPaywallRequest,
  takePurchaseConfirmation,
} from '@/hooks/monetization/access-gate';
import { useIsPreviewMode } from '@/hooks/use-is-preview-mode';
import { useMentorSettings } from '@/hooks/use-mentors/use-mentor-settings';
import { useAppSelector } from '@/lib/hooks';
import type { TenantKeyMentorIdParams } from '@/lib/types';
import type { RootState } from '@/store';

// The root of the SDK's TopBanner, which the credits banner renders.
const CREDITS_BANNER_SELECTOR = '#top-banner-component';

// The banner sits above the sidebar shell, which is sized to the whole
// viewport, so the shell is shortened by the banner's height while it shows
// and put back after: the same adjustment the SDK's SubscriptionTopBanner
// makes for the credits banner.
const SHELL_STYLES: Array<
  [selector: string, styles: (bannerHeight: number) => Record<string, string>]
> = [
  [
    '[data-slot="sidebar-wrapper"]',
    (height) => ({
      maxHeight: `calc(100vh - ${height}px)`,
      top: '3px',
      position: 'relative',
    }),
  ],
  [
    '#main-content-container > div',
    () => ({ position: 'relative', top: '-12px' }),
  ],
  [
    '[data-slot="sidebar-container"]',
    (height) => ({ top: '48px', height: `calc(100% - ${height}px)` }),
  ],
  [
    '[data-slot="sidebar-inset"]',
    (height) => ({ height: `calc(100dvh - ${height}px)` }),
  ],
  ['body', () => ({ overflow: 'hidden' })],
];

/**
 * The access check's answer when it is a paywall for `mentorId`: a denial
 * with at least one price to pay.
 */
function paywallFor(
  monetization: RootState['monetization'],
  mentorId: string | undefined,
) {
  const { displayMonetizationCheckoutModal, accessCheckResponse } =
    monetization;
  const pricing = accessCheckResponse?.pricing;
  if (
    !displayMonetizationCheckoutModal ||
    !accessCheckResponse ||
    // The last agent's paywall, still held until this agent's check answers.
    accessCheckResponse.item_id !== mentorId ||
    !pricing?.prices?.length
  ) {
    return null;
  }
  return { ...accessCheckResponse, pricing };
}

/**
 * The paywall of an agent the user has not bought: the plans dialog opens when
 * the access check denies access, and a banner across the top reopens it after
 * it is closed, as does a message sent anyway. Off while previewing an agent.
 * On the return from buying the agent, it says so once access is granted.
 */
export function MonetizationWrapper() {
  const t = useTranslations('monetizationWrapperIndex');
  const isPreviewMode = useIsPreviewMode();
  const { tenantKey, mentorId } = useParams<TenantKeyMentorIdParams>();
  const store = useStore<RootState>();
  const monetization = useAppSelector((state) => state.monetization);
  const { displayMonetizationCheckoutModal, accessCheckResponse } =
    monetization;
  const purchasedAgentName = useMentorSettings().data.mentorName?.trim();
  // One banner at a time, since each sizes the shell to its own height: the
  // SDK's credits banner, which shows when enabled with billing on, wins
  // until it is closed.
  const creditsBannerEnabled = useAppSelector(
    (state) => state.topBanner.topBannerOptions.enabled,
  );
  const stripeActivated = useIsStripeActivated();
  const creditsBannerShown = !!creditsBannerEnabled && stripeActivated;
  const [creditsBannerClosed, setCreditsBannerClosed] = useState(false);
  const creditsBannerOnTop = creditsBannerShown && !creditsBannerClosed;
  const [modalOpen, setModalOpen] = useState(false);
  const savedShellStyles = useRef(
    new Map<HTMLElement, Record<string, string>>(),
  );
  const checkedAgentId = accessCheckResponse?.item_id;

  // Once per checked agent: a repeat check of the same agent leaves a closed
  // dialog closed, and the next agent opens its own plans.
  useEffect(() => {
    setModalOpen(displayMonetizationCheckoutModal);
  }, [displayMonetizationCheckoutModal, checkedAgentId]);

  // Takes a 402 only while this agent's paywall shows. The store is read when
  // the request comes: one can arrive between the check's answer and the
  // render that shows it.
  useEffect(
    () =>
      onMonetizationPaywallRequest(({ showPlans }) => {
        if (
          isPreviewMode ||
          !paywallFor(store.getState().monetization, mentorId)
        ) {
          return false;
        }
        if (showPlans) setModalOpen(true);
        return true;
      }),
    [isPreviewMode, mentorId, store],
  );

  // The credits banner tells nobody it was closed, so its leaving the page is
  // watched for (one that is not on the page leaves the top free). Once
  // turned off, it shows again when next turned on.
  useEffect(() => {
    if (!creditsBannerShown) {
      setCreditsBannerClosed(false);
      return;
    }
    if (creditsBannerClosed) return;
    const creditsBanner = document.querySelector(CREDITS_BANNER_SELECTOR);
    if (!creditsBanner?.parentNode) {
      setCreditsBannerClosed(true);
      return;
    }
    const observer = new MutationObserver(() => {
      if (!creditsBanner.isConnected) setCreditsBannerClosed(true);
    });
    observer.observe(creditsBanner.parentNode, { childList: true });
    return () => observer.disconnect();
  }, [creditsBannerShown, creditsBannerClosed]);

  // On the return from buying this agent, says it worked once the access
  // check grants access (see `takePurchaseConfirmation`).
  useEffect(() => {
    if (!tenantKey || !mentorId || !hasPurchaseReturn()) return;
    const key = monetizationAccessKey('mentor', tenantKey, mentorId);
    return onMonetizationAccessCheckSettled(() => {
      if (takePurchaseConfirmation(key)) {
        toast.success(
          t('accessGranted', {
            agentName: purchasedAgentName || t('agentFallbackName'),
          }),
        );
      }
    });
  }, [tenantKey, mentorId, purchasedAgentName]);

  // Runs again on every resize, so only the first run records what to restore.
  const shortenShell = useCallback((banner: HTMLDivElement) => {
    const saved = savedShellStyles.current;
    for (const [selector, stylesFor] of SHELL_STYLES) {
      const element = document.querySelector<HTMLElement>(selector);
      if (!element) continue;
      const styles = stylesFor(banner.clientHeight);
      if (!saved.has(element)) {
        const current = element.style as unknown as Record<string, string>;
        saved.set(
          element,
          Object.fromEntries(Object.keys(styles).map((k) => [k, current[k]])),
        );
      }
      Object.assign(element.style, styles);
    }
  }, []);

  const restoreShell = useCallback(() => {
    savedShellStyles.current.forEach((styles, element) =>
      Object.assign(element.style, styles),
    );
    savedShellStyles.current.clear();
  }, []);

  const paywall = paywallFor(monetization, mentorId);
  if (isPreviewMode || !paywall) return null;

  const { pricing } = paywall;
  const agentName = pricing.item_name?.trim() || t('agentFallbackName');

  return (
    <>
      {!creditsBannerOnTop && (
        <TopBanner
          // Mounted anew when the credits banner is turned off: its exit puts
          // the shell back, so this banner shortens it again.
          key={`${paywall.item_id}:${creditsBannerShown}`}
          parentContainerSelector={SUBSCRIPTION_BANNER_PARENT_SELECTOR}
          bannerText={t('bannerText', { agentName })}
          buttonLabel={t('buttonLabel')}
          buttonHandler={() => setModalOpen(true)}
          onLoad={shortenShell}
          onClose={restoreShell}
        />
      )}
      <PaywallModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        pricing={pricing}
        platformKey={tenantKey}
        itemId={paywall.item_id}
        itemType={paywall.item_type}
      />
    </>
  );
}
