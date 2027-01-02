'use client';

// First, for its side effect: it must run before this file's listeners exist.
import '@/lib/html-preview-frame';
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from 'next/navigation';

import { config } from '@/lib/config';
import {
  useIsAdmin,
  useUsername,
  useCurrentTenant,
  useUserTenants,
  useVisitingTenant,
  useDmToken,
  useAxdToken,
  useDmTokenExpires,
  useAxdTokenExpires,
  useUserData,
} from '@/hooks/use-user';
import {
  isInIframe,
  isLoggedIn,
  LocalStorageService,
  saveUserObjectToLocalStorage,
  sendMessageToParentWebsite,
  deleteCookieOnAllDomains,
} from '@/lib/utils';
import { isAgentPanelFrame } from '@/lib/agent-panels';
import {
  initializeDataLayer,
  TokenResponse,
  useLazyGetMentorPublicSettingsQuery,
} from '@iblai/iblai-js/data-layer';
import { redirectToAuthSpa } from '@/lib/utils';
import { tokenRefreshUrl } from '@/lib/token-refresh';
import {
  clearAuthRecovery,
  clearSignInRequired,
  isAuthRecoveryInProgress,
  isAuthRecoveryPending,
  markAuthRecovery,
  resolveAuthRecovery,
} from '@/lib/auth-recovery-lock';
import {
  isDeadHostSession,
  refreshSessionFromHost,
  setAgentOpensWithoutSignIn,
} from '@/lib/host-session-refresh';
import AppProvider from './app-provider';
import { useEffect, useMemo, useState } from 'react';
import Script from 'next/script';
import { useTenantKey } from '@/hooks/use-tenants';
import { TenantKeyMentorIdParams } from '@/lib/types';
import { handleTenantSwitch } from '@/lib/utils';
import { getAuthItem, getPerTabAuthSnapshot } from '@/lib/auth-storage';
import {
  useTenantSwitchSync,
  refreshTenantSwitchLock,
  isTenantSwitchInProgress,
  AUTH_TOKENS_UPDATED_EVENT,
  SUBSCRIPTION_CREDIT_LIMIT_ERROR_MESSAGE,
  useOpencode402,
  SubscriptionConfigProvider,
} from '@iblai/iblai-js/web-utils';
import {
  AuthProvider,
  TenantProvider,
  MentorProvider,
  TenantContextProvider,
  AuthContextProvider,
  selectShowingSharedChat,
  isJSON,
} from '@iblai/iblai-js/web-utils';
import { AppLoader } from '@/components/app-loader';
import { useIsPreviewMode } from '@/hooks/use-is-preview-mode';
import {
  ANONYMOUS_USERNAME,
  LOCAL_STORAGE_KEYS,
  MENTOR_VISIBILITY_VALUES,
} from '@/lib/constants';
import { useInChromeExtension } from '@/hooks/use-in-chrome-extension';
import { useEmbedMode } from '@/hooks/use-embed-mode';
import {
  embedContextQuery,
  appendEmbedContext,
  persistEmbedContextFromUrl,
} from '@/lib/embed-context';
import { customErrorMessages } from '@/lib/error';
import { useIframeHandlers } from '@/lib/handlers';
import { useIframeMessageHandler } from '@iblai/iblai-js/web-containers';
import { SentryInit } from '@/components/sentry-init';
import { LanguagePreferenceSync } from '@/components/language-preference-sync';
import { TenantLock } from '@/components/tenant-lock';
import { WebContainersLocaleProvider } from '@/components/web-containers-locale-provider';
import { MentorTimeTrackingProvider } from '@/hooks/use-mentor-time-tracking';
import { useSelector } from 'react-redux';
import {
  updateRbacPermissions,
  markMentorPermissionsLoaded,
  markPlatformPermissionsLoaded,
  resetMentorPermissionsLoaded,
} from '@/features/rbac/rbac-slice';
import { useAppDispatch } from '@/lib/hooks';
import { toast } from 'sonner';
//import { useLazyGetTenantMetadataQuery } from '@iblai/iblai-js/data-layer';
import { useTenantObjectMetadata } from '@/hooks/use-tenant-object-metadata';
import { sanitizeCss } from '@iblai/iblai-js/web-containers';
import {
  isTauriOfflineMode,
  isOfflineServerOrigin,
} from '@/hooks/use-tauri-offline';
import { isTauriApp } from '@/types/tauri';
import { hideInitialLoader } from '@/lib/initial-loader';
import { useOpencodeLearner } from '@/hooks/use-opencode-learner';
import { useOpencodeAuthRequired } from '@/hooks/use-opencode-auth-required';
import { usePaywallAware402ErrorCheck } from '@/hooks/monetization/use-paywall-aware-402';
import { useMonetizationCheck } from '@/hooks/monetization/use-monetization-check';
import {
  monetizationAccessKey,
  rememberPurchaseReturn,
} from '@/hooks/monetization/access-gate';

// What the billing app's checkout callback adds to the agent URL after a
// purchase.
const PURCHASE_RETURN_PARAMS = ['email', 'platform_key', 'subscription_id'];
// The agent a signed-out buyer is sent to sign in for. In sessionStorage, so
// it survives the sign-in round trip in this tab. Only a purchase return
// leaving for that sign-in sets it, never a link to the page the buyer comes
// back to. Any other ?email= link without stripe_checkout_id clears it, so
// the link cannot end in confirming an earlier purchase whose sign-in was
// left unfinished. Ecommerce returns (?stripe_checkout_id=) leave it alone.
const PURCHASE_RETURN_STORAGE_KEY = 'purchase-return';

export default function Providers({ children }: { children: React.ReactNode }) {
  const { handle402Error } = usePaywallAware402ErrorCheck();
  const [ready, setReady] = useState(false);
  // The plan picker's bullets, from env; read once so the config stays stable.
  const planFeatures = useMemo(() => config.planFeatures(), []);

  // Desktop only (no-op elsewhere): tell the Rust model proxy who is signed in,
  // before any chat surface can send a Code turn.
  useOpencodeLearner();
  // Desktop only: a Code-turn 402 (insufficient credit) gets normal chat's UX.
  useOpencode402();
  // Desktop only: a Code turn on a signed-out Codex / Claude Code says how to sign in.
  useOpencodeAuthRequired();

  // Mirror the embed-context params into sessionStorage on first load so embed
  // mode survives later navigations that rebuild the URL without them — notably
  // the hard `window.location.href` resets below. See lib/embed-context.
  useEffect(() => {
    persistEmbedContextFromUrl();
  }, []);

  useEffect(() => {
    deleteCookieOnAllDomains('ibl_tenant_switching', window.location.hostname);
    // If we just landed from a tenant switch, extend the suppression window
    // from this load so a stale tab can't revert after the round-trip settles.
    // (Lock is shared across tabs; refreshTenantSwitchLock is a no-op when no
    // active lock exists, so normal loads are unaffected.)
    refreshTenantSwitchLock();
    sendMessageToParentWebsite({
      loaded: true,
      auth: getPerTabAuthSnapshot(),
    });
  }, []);

  // Keep this tab in sync with tenant switches from other tabs (self-echo
  // filtered, shared lock refreshed). Coordination lives in the SDK.
  useTenantSwitchSync();

  const handlers = useIframeHandlers();

  useIframeMessageHandler({
    handlers,
    defaultHandler: (data) => {
      // agent-ai sends auth data either as an object (`userObject`) or as a
      // JSON string (`iblData`, `JSON.stringify(localStorage)`). Only the
      // object form was handled, so every string-form reply — including the
      // one answering a `tenantSwitch` — was dropped without a trace.
      let payload = data;
      if (typeof payload === 'string') {
        try {
          payload = JSON.parse(payload);
        } catch {
          return;
        }
      }
      if (!payload?.dm_token) {
        return;
      }

      // The host re-sends its auth data every time we announce ourselves
      // (`ready`/`loaded`), and saving it reloads us — which announces us
      // again. Acting on an identical payload therefore loops forever: save,
      // reload, receive the same data, save. Only act on a real change.
      const unchanged =
        getAuthItem('dm_token') === payload.dm_token &&
        getAuthItem('tenant') === payload.tenant;
      if (unchanged || isDeadHostSession(payload)) {
        // The host has nothing newer, so waiting out the timeout only delays
        // the sign-in prompt (iblai/iblai-platform#3079).
        if (isAuthRecoveryPending()) resolveAuthRecovery(false);
        return;
      }

      // A new session arrived (e.g. the host's answer to our `authExpired`) —
      // release the recovery lock so a later expiry can recover again.
      clearAuthRecovery();
      clearSignInRequired();
      saveUserObjectToLocalStorage(payload);

      // Fresh tokens just landed in THIS window. The browser's `storage` event
      // only fires in OTHER windows, and a refresh often leaves `username`
      // unchanged (the user was already known — e.g. an LTI launch seeds user
      // data early and only the tokens were missing), so the AuthProvider's
      // username-keyed check would never re-run and the embed would stay stuck
      // on its loading fallback. Tell the provider to re-check in place; this
      // replaces the full page reload we used to do here (which re-downloaded
      // every asset).
      window.dispatchEvent(new Event(AUTH_TOKENS_UPDATED_EVENT));

      // If a data-layer refresh round-trip is awaiting this reply, resolve it so
      // the failed request REPLAYS with the new tokens.
      if (isAuthRecoveryPending()) {
        resolveAuthRecovery(true);
      }
    },
  });

  const loadDataLayer = () => {
    initializeDataLayer(
      config.dmUrl(),
      config.lmsUrl(),
      config.legacyLmsUrl(),
      LocalStorageService.getInstance(),
      {
        401: () => {
          // Don't redirect to auth when in Tauri offline mode
          if (isTauriApp() && isTauriOfflineMode()) {
            console.log(
              '[auth-redirect] Skipping 401 redirect - Tauri offline mode',
            );
            return;
          }
          // Don't redirect on shareable links — the user may be visiting a
          // different tenant and some tenant-scoped API calls will 401.  The
          // public-settings endpoint still provides all the data we need.
          const urlParams = new URLSearchParams(window.location.search);
          if (urlParams.get('token')) {
            console.log(
              '[auth-redirect] Skipping 401 redirect - shareable link',
            );
            return;
          }
          // Single-flight: a burst of concurrent 401s should recover ONCE.
          // The first 401 starts recovery; the rest are suppressed until new
          // tokens arrive (clears the lock) or the TTL lapses. Without this,
          // each 401 posts its own `authExpired` (iframed) / triggers its own
          // redirect, and the embed recovers once per failed request.
          if (isAuthRecoveryInProgress()) {
            console.log(
              '[auth-redirect] auth recovery already in progress — skipping duplicate 401',
            );
            return;
          }
          markAuthRecovery();
          console.log('[auth-redirect] API returned 401 Unauthorized');
          redirectToAuthSpa(undefined, undefined, true);
        },
        402: () =>
          handle402Error({ error: SUBSCRIPTION_CREDIT_LIMIT_ERROR_MESSAGE }),
      },
      undefined,
      // Always ours: left undefined, the data layer mints tokens itself from
      // the edX session (`consolidated-token/proxy/`), and this app makes no
      // calls to the edX LMS.
      () => {
        // Embedded: ask the host and await the reply, so the data layer
        // replays the failed request instead of the page reloading under it.
        if (isInIframe()) return refreshSessionFromHost();
        // Standalone: the auth app re-mints and returns us to this page with
        // the session intact. Resolving false abandons the replay, which is
        // right — we are leaving, and the request goes out again on the way
        // back.
        window.location.href = tokenRefreshUrl();
        return Promise.resolve(false);
      },
      // Send the LMS and Studio calls through DM's edX proxy instead of
      // straight to the LMS. The proxy authorises them with the DM token and
      // takes the tenant and user from `iblai-org` / `iblai-user`, which the
      // data layer only sends from 2.74.3 — hence the pin bump with this.
      { edxProxy: true },
    );
    setReady(true);
  };

  const embed = useEmbedMode();
  const inExtensionPanel = useInChromeExtension();

  useEffect(() => {
    if (typeof window.__ENV__ !== 'undefined') {
      loadDataLayer();
    } else {
      const script = document.createElement('script');
      script.src = '/env.js';
      script.async = false;
      script.onload = () => loadDataLayer();
      script.onerror = () => loadDataLayer();
      document.head.appendChild(script);
    }
  }, []);

  const username = useUsername();
  const signedInEmail = useUserData()?.user_email;
  const { tenant: tenantKey, saveTenant } = useTenantKey();

  const isAdmin = useIsAdmin();
  const { tenantKey: tenantKeyParams, mentorId } =
    useParams<TenantKeyMentorIdParams>();

  const [getMentorPublicSettings] = useLazyGetMentorPublicSettingsQuery();
  const { checkMentorAccess } = useMonetizationCheck();

  // Check if we're in Tauri offline mode early - needed to skip API calls
  // Use isOfflineServerOrigin() as primary check since it works before Tauri scripts run
  const isTauriOfflineEarly =
    isOfflineServerOrigin() || (isTauriApp() && isTauriOfflineMode());

  // Debug logging - always log in potential offline scenarios
  if (
    typeof window !== 'undefined' &&
    typeof localStorage?.getItem === 'function'
  ) {
    const isOfflineOrigin = isOfflineServerOrigin();
    if (isOfflineOrigin || isTauriApp()) {
      console.log('[Providers] Tauri offline mode check:', {
        isOfflineServerOrigin: isOfflineOrigin,
        origin: window.location.origin,
        pathname: window.location.pathname,
        isTauriApp: isTauriApp(),
        isTauriOfflineMode: isTauriOfflineMode(),
        globalFlag: (window as any).__TAURI_OFFLINE_MODE__,
        localStorageFlag: localStorage.getItem('tauri_offline_mode'),
        isTauriOfflineEarly,
      });
      console.log('[Providers] useParams result:', {
        tenantKeyParams,
        mentorId,
      });
    }
  }

  const metadata = useTenantObjectMetadata(tenantKeyParams);
  const tenantAdvancedCSS = isJSON(metadata?.mentor_advanced_css)
    ? sanitizeCss(JSON.parse(metadata?.mentor_advanced_css) as string)
    : '';
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const showingSharedChat = useSelector(selectShowingSharedChat);

  const email = searchParams.get('email');
  const stripeCheckoutID = searchParams.get('stripe_checkout_id');
  // The return from an agent purchase also carries ?email= (the buyer's), so
  // only a missing or different session is sent to sign in as that email.
  const emailIsSignedIn =
    !!email &&
    !!signedInEmail &&
    isLoggedIn() &&
    email.trim().toLowerCase() === signedInEmail.trim().toLowerCase();
  const isOwnEmailLink = emailIsSignedIn && !stripeCheckoutID;
  // Only the checkout callback adds subscription_id, and only once it has
  // recorded the purchase, so only then is the purchase confirmed (as in the
  // LMS). Any link can carry ?email=, even to an agent the person could
  // already use.
  const isPurchaseReturn = !!searchParams.get('subscription_id');

  // Takes the email out of the address bar, purchase return or not. It must
  // go: while it stays, a sign-out on this page would flip the early return
  // below on a later render and skip every hook after it.
  useEffect(() => {
    if (!isOwnEmailLink) return;
    if (!isPurchaseReturn) {
      window.sessionStorage.removeItem(PURCHASE_RETURN_STORAGE_KEY);
    } else if (tenantKeyParams && mentorId) {
      // Remembered before the params go: the paywall says the purchase worked
      // once this agent's access check grants access.
      rememberPurchaseReturn(
        monetizationAccessKey('mentor', tenantKeyParams, mentorId),
      );
    }
    const url = new URL(window.location.href);
    PURCHASE_RETURN_PARAMS.forEach((key) => url.searchParams.delete(key));
    window.history.replaceState(
      null,
      '',
      `${url.pathname}${url.search}${url.hash}`,
    );
  }, [isOwnEmailLink]);

  // Back from the sign-in below, the first signed-in load of an agent page
  // uses the marker up: the paywall confirms the purchase if this is the
  // agent bought. Not while the address has ?email=, which may be leaving
  // for that sign-in with another account still signed in.
  useEffect(() => {
    if (email || !isLoggedIn() || !tenantKeyParams || !mentorId) return;
    const boughtKey = window.sessionStorage.getItem(
      PURCHASE_RETURN_STORAGE_KEY,
    );
    if (boughtKey === null) return;
    window.sessionStorage.removeItem(PURCHASE_RETURN_STORAGE_KEY);
    const key = monetizationAccessKey('mentor', tenantKeyParams, mentorId);
    if (boughtKey === key) rememberPurchaseReturn(key);
  }, [email, tenantKeyParams, mentorId, username]);

  //don't logout user when coming back stripe. explain the presence of !stripeCheckoutID
  if (
    email &&
    typeof window !== 'undefined' &&
    !stripeCheckoutID &&
    !emailIsSignedIn
  ) {
    // Once signed in, come back to this page, not the home page, and without
    // the email or the checkout ids.
    const returnParams = new URLSearchParams(window.location.search);
    PURCHASE_RETURN_PARAMS.forEach((key) => returnParams.delete(key));
    const returnQuery = returnParams.toString();
    localStorage.setItem(
      LOCAL_STORAGE_KEYS.REDIRECT_TO,
      `${window.location.pathname}${returnQuery ? `?${returnQuery}` : ''}`,
    );
    if (!isPurchaseReturn) {
      window.sessionStorage.removeItem(PURCHASE_RETURN_STORAGE_KEY);
    } else if (tenantKeyParams && mentorId) {
      window.sessionStorage.setItem(
        PURCHASE_RETURN_STORAGE_KEY,
        monetizationAccessKey('mentor', tenantKeyParams, mentorId),
      );
    }
    const tenantParam = tenantKeyParams
      ? `&tenant=${encodeURIComponent(tenantKeyParams)}`
      : '';
    window.location.href = `${config.authUrl()}/login?enforce_logout=1&logout=1&email=${encodeURIComponent(email)}&app=mentor&redirect-to=${window.location.origin}${tenantParam}`;
    return;
  }
  const [externalCSS, setExternalCSS] = useState('');
  const [externalJS, setExternalJS] = useState('');
  const [defaultEmbedCSS, setDefaultEmbedCSS] = useState('');
  const router = useRouter();

  const fullPathname =
    pathname + (searchParams.toString() ? `?${searchParams.toString()}` : '');
  const switchingMentor = searchParams.get('switching-mentor');
  // AppLayout's compact view (a PIP window or embedded view) has no paywall.
  const isCompactMode = searchParams.get('compact') === 'true';
  const isSsoLoginRoute = /^\/sso-login/.test(pathname);
  const isVersionRoute = /^\/version/.test(pathname);
  // Workflow pages manage their own mentor context; skip MentorProvider's mentor check
  // to prevent it from redirecting when the URL's mentorId changes during navigation.
  const isWorkflowPage = /\/workflows\//.test(pathname);
  // The tenant-scoped Projects index (/platform/<tenant>/projects) has no mentor in
  // the URL, so MentorProvider would otherwise pick a default mentor and redirect to
  // the chat page. Like workflow pages it manages its own context, so skip the mentor
  // check. Match the index path only — the project chat route
  // (/platform/<tenant>/projects/<projectId>/<mentorId>) still needs the mentor check.
  const isProjectsIndexPage = /\/projects\/?$/.test(pathname);
  // Tenant-wide analytics (/platform/<tenant>/analytics[/<tab>]) reports on the
  // whole tenant, so it deliberately carries no mentor in the URL and would
  // otherwise be redirected to the default agent's chat page — same trap as the
  // Projects index. Anchored on the third segment so the per-agent section
  // (/platform/<tenant>/<mentorId>/analytics) still gets the mentor check.
  const isTenantAnalyticsPage = /^\/platform\/[^/]+\/analytics(\/|$)/.test(
    pathname,
  );
  // A certificate inside the app (/platform/<tenant>/credentials/<id>) belongs
  // to the tenant, not to an agent, so it carries no mentor in the URL either.
  const isTenantCredentialPage =
    /^\/platform\/[^/]+\/credentials\/[^/]+\/?$/.test(pathname);
  // Pages that own their mentor context and must not be redirected away when the
  // URL has no mentorId segment.
  const skipMentorCheck =
    isWorkflowPage ||
    isProjectsIndexPage ||
    isTenantAnalyticsPage ||
    isTenantCredentialPage;

  // Use the same offline check (already computed above)
  const isTauriOffline = isTauriOfflineEarly;

  const { saveCurrentTenant } = useCurrentTenant();
  const { saveDmToken } = useDmToken();
  const { saveAxdToken } = useAxdToken();
  const { saveDmTokenExpires } = useDmTokenExpires();
  const { saveAxdTokenExpires } = useAxdTokenExpires();
  const { saveVisitingTenant, removeVisitingTenant } = useVisitingTenant();
  const { saveUserTenants } = useUserTenants();
  const isPreviewMode = useIsPreviewMode();
  const dispatch = useAppDispatch();
  // A new mentor means the permissions in the store belong to the previous
  // one. Clearing the flag puts the composer back into "waiting" until this
  // mentor's own answer lands, rather than letting it act on a verdict that
  // was about a different agent.
  //
  // But the SDK's MentorProvider only fetches mentor RBAC for a signed-in user
  // (it guards the load on `isLoggedIn`). An anonymous viewer's answer therefore
  // never arrives, so for them we mark it loaded right away — otherwise the
  // composer's `awaitingMentorPermissions` gate stays stuck and an
  // anonymous-allowed mentor renders a permanently disabled "no permission to
  // chat" input. Anonymous chat is governed by the mentor's public-access
  // rules, not by a mentor-scoped RBAC grant they can never hold.
  //
  // Pages that skip the mentor check (workflows among them) request no mentor
  // from MentorProvider, so no answer arrives there either: the workflow
  // Preview's composer stayed disabled for the signed-in editor. The server
  // still refuses a chat the user may not have.
  useEffect(() => {
    dispatch(
      username && !skipMentorCheck
        ? resetMentorPermissionsLoaded()
        : markMentorPermissionsLoaded(),
    );
  }, [mentorId, username, skipMentorCheck, dispatch]);
  const [useMentorProvider, setUseMentorProvider] = useState(true);

  function saveUserTokens(tokenResponse: TokenResponse) {
    saveAxdToken(tokenResponse.axd_token.token);
    saveAxdTokenExpires(tokenResponse.axd_token.expires);
    saveDmToken(tokenResponse.dm_token.token);
    saveDmTokenExpires(tokenResponse.dm_token.expires);
  }

  // `embedContextQuery()` (from lib/embed-context) carries the embed params
  // across mentor redirects: MentorProvider re-resolves the mentor once you're
  // already on /platform/{tenant}/{mentorId} and calls redirectToMentor again,
  // where the query would otherwise be dropped, stripping the embed view. It
  // reads the live URL first, then the persisted copy, so it works even after a
  // hard reset has wiped the query.
  function redirectToNoMentorsPage() {
    router.push(`/platform/${tenantKey}/explore${embedContextQuery()}`);
  }

  function redirectToCreateMentor() {
    router.push('/create-mentor');
  }

  function redirectToMentor(tenantKey: string, mentorId: string) {
    router.push(`/platform/${tenantKey}/${mentorId}${embedContextQuery()}`);
  }

  function onLoadMentorsPermissions(
    rbacPermissions: Record<string, unknown> | undefined,
  ) {
    dispatch(updateRbacPermissions(rbacPermissions ?? {}));
    // Marked even when `rbacPermissions` is undefined: the request settled,
    // and "it failed" is an answer. Without this a failed load would hold the
    // composer disabled forever rather than falling back to the permissive
    // default the absence of a mentor key already means.
    dispatch(markMentorPermissionsLoaded());
  }

  async function handleMentorNotFound() {
    // The error page hides its home button in an embed, so in the panel a
    // deleted or revoked agent would be a dead end. The platform root is the
    // picker, which the panel can now use.
    if (inExtensionPanel) {
      const tKey = tenantKeyParams || tenantKey;
      if (tKey) return router.push(`/platform/${tKey}${embedContextQuery()}`);
    }
    const existingParams = searchParams.toString();
    const errorUrl = `/error/404?errorType=${customErrorMessages.mentorNotFound.key}`;
    const finalUrl = existingParams
      ? `${errorUrl}&${existingParams}`
      : errorUrl;
    router.push(finalUrl);
  }

  function onLoadPlatformpermissions(
    rbacPermissions: Record<string, unknown> | undefined,
  ) {
    dispatch(updateRbacPermissions(rbacPermissions ?? {}));
    // Undefined means the request failed: still an answer, so links waiting
    // on it are refused rather than left pending.
    dispatch(markPlatformPermissionsLoaded());
  }

  const middleware = useMemo(() => {
    const map = new Map();

    // allow user to go to version page without auth
    map.set(new RegExp('^\/version'), async () => false);

    map.set(
      new RegExp('^\/provider-association\/stripe\/callback\/([a-zA-Z0-9_-]+)'),
      () => {
        return false;
      },
    );

    // allow user to view an anonymous mentor
    map.set(
      new RegExp('^\/platform\/([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_-]+)'),
      async () => {
        // Re-check Tauri offline mode at middleware execution time
        // This is important because the script may have set the flag after React rendered
        const isOfflineNow = isTauriApp() && isTauriOfflineMode();

        // In Tauri offline mode, skip the API call and allow access
        // The cached data will be used by the page components
        if (isOfflineNow) {
          console.log(
            '[Providers] Tauri offline mode - skipping getMentorPublicSettings middleware',
          );
          return false;
        }

        // Don't make API call if params aren't ready yet
        if (!mentorId || !tenantKeyParams) {
          console.log(
            '[Providers] Params not ready, skipping getMentorPublicSettings',
            {
              mentorId,
              tenantKeyParams,
              isOfflineNow,
            },
          );
          return false;
        }

        console.log(
          'calling getMentorPublicSettings',
          JSON.stringify({
            mentorId,
            tenantKeyParams,
            username,
            isOfflineNow,
          }),
        );

        const publicSettingsArgs = {
          mentor: mentorId,
          org: tenantKeyParams,
          // @ts-ignore
          userId: username ?? ANONYMOUS_USERNAME,
        };

        try {
          // `preferCacheValue` resolves straight from the RTK Query cache entry.
          // `unwrap()` only rejects when that entry is in an error state, so a
          // pending or never-populated entry resolves `undefined` instead of
          // throwing. That happens when an in-flight request is torn down --
          // e.g. the service worker's `controllerchange` reload lands while
          // `username` flips anonymous -> authenticated and re-runs this
          // middleware under a second cache key.
          let response = await getMentorPublicSettings(
            publicSettingsArgs,
            true, // preferCacheValue - use cached data if available
          ).unwrap();

          if (!response) {
            // Cache miss masquerading as a success. Force a real request so the
            // tenant's custom CSS/JS still gets applied instead of silently
            // being skipped.
            response = await getMentorPublicSettings(
              publicSettingsArgs,
              false, // force a refetch
            ).unwrap();
          }

          if (!response) {
            // Still nothing to go on. Fail open, matching the outcome the
            // previous unguarded `response.custom_css` deref produced via its
            // catch block, so a transient network failure never locks a viewer
            // out of a mentor that allows anonymous access.
            console.warn(
              'getMentorPublicSettings resolved with no data; skipping embed styling',
            );
            return false;
          }

          if (isInIframe()) {
            // Ours, and the embed layout needs it wherever that layout is used.
            setDefaultEmbedCSS(config.defaultEmbedCssUrl() ?? '');
            // The agent's own code, which an embed runs because it is a host
            // page's frame, usually on another origin. A panel is this page's
            // own frame, signed in as this person, so the same script would
            // read their tokens and reach into their main window.
            if (!isAgentPanelFrame()) {
              setExternalCSS(response.custom_css ?? '');
              setExternalJS(response.custom_javascript ?? '');
            }
            console.log('getMentorPublicSettings response', {
              allow_anonymous: response.allow_anonymous,
            });
          }

          const opensWithoutSignIn =
            response.allow_anonymous ||
            response.mentor_visibility === MENTOR_VISIBILITY_VALUES.ANYONE;
          setAgentOpensWithoutSignIn(mentorId, Boolean(opensWithoutSignIn));
          return !opensWithoutSignIn;
        } catch (error) {
          console.error('getMentorPublicSettings failed', error);
          return false;
        }
      },
    );

    // allow user to go to sso-login page without auth
    map.set(new RegExp('^\/sso-login'), async () => {
      return false;
    });

    // allow user to go to error page without auth
    map.set(new RegExp('^\/error\/([0-9]+)'), async () => false);

    // allow user to share a chat link without auth
    map.set(new RegExp('^\/share\/chat\/([a-zA-Z0-9_-]+)'), async () => {
      return false;
    });

    // allow anyone with the link to view a certificate without auth
    map.set(
      new RegExp('^\/(certificates|credentials)\/[^/]+\/?$'),
      async () => false,
    );

    // allow user to go to oauth page without auth
    map.set(new RegExp('^\/uploads\/?'), async () => false);

    // allow user to go to oauth page without auth
    map.set(new RegExp('^/\\?oauth=.*'), async () => false);

    // allow user to go to google oauth callback page without auth
    map.set(new RegExp('^\/google-oauth-callback\/?'), async () => false);

    return map;
  }, [mentorId, tenantKeyParams, username]);

  if (!ready) return null;

  // In Tauri offline mode, bypass all provider chains and render directly
  // This prevents any provider from blocking rendering while waiting for API responses
  // But we still need to provide stub contexts so hooks don't crash
  if (isTauriOfflineEarly) {
    console.log(
      '[Providers] Tauri offline mode - bypassing provider chain, rendering directly',
    );
    // Hide initial loader since we're rendering directly
    hideInitialLoader();

    // Create stub context values with no-op functions for offline mode
    // Must match exact types from @iblai/web-utils
    const stubTenantContext = {
      determineUserPath: false,
      setDetermineUserPath: () => {},
      tenantKey: tenantKeyParams || '',
      setTenantKey: () => {},
      metadata: metadata || {},
      setMetadata: () => {},
    };

    const stubAuthContext = {
      userIsAccessingPublicRoute: false,
      setUserIsAccessingPublicRoute: () => {},
      isLoggedIn: false,
    };

    return (
      <WebContainersLocaleProvider>
        <SentryInit />
        <MentorTimeTrackingProvider intervalSeconds={30} enabled={false} />
        <AuthContextProvider value={stubAuthContext}>
          <TenantContextProvider value={stubTenantContext}>
            <AppProvider>
              {tenantAdvancedCSS && <style>{tenantAdvancedCSS}</style>}
              {children}
            </AppProvider>
          </TenantContextProvider>
        </AuthContextProvider>
      </WebContainersLocaleProvider>
    );
  }

  return (
    <SubscriptionConfigProvider
      config={{
        mainTenantKey: config.mainTenantKey(),
        platformName: config.iblPlatform(),
        mentorUrl: config.mentorUrl(),
        stripeEnabled: config.stripeEnabled() === 'true',
        supportEmail: config.supportEmail(),
        planFeatures,
      }}
    >
      <WebContainersLocaleProvider>
        <SentryInit />
        <LanguagePreferenceSync />
        <MentorTimeTrackingProvider intervalSeconds={30} enabled={true} />

        <AuthProvider
          skip={isSsoLoginRoute || isVersionRoute || isTauriOffline}
          redirectToAuthSpa={(
            redirectTo = undefined,
            platformKey = undefined,
            logout = false,
            saveRedirect = true,
          ) => {
            // Don't redirect to auth when in Tauri offline mode
            /* istanbul ignore next -- @preserve Tauri offline guard unreachable: component returns early at L223 */
            if (isTauriOffline) {
              console.log(
                '[Providers] Skipping auth redirect - Tauri offline mode',
              );
              return;
            }
            redirectToAuthSpa(redirectTo, platformKey, logout, saveRedirect);
          }}
          username={username || ''}
          middleware={middleware}
          pathname={fullPathname}
          token={searchParams.get('token') ?? undefined}
          storageService={LocalStorageService.getInstance()}
          enableStorageSync={
            !showingSharedChat &&
            !isTauriOffline &&
            !searchParams.get('token') &&
            // Never in an embed. The embed owns its session in localStorage
            // (installed via /sso-login-complete); the shared base-domain cookies
            // belong to the HOST. Cross-SPA sync here reads the host's stale
            // cookies back over a freshly-installed session — e.g. after a tenant
            // switch it reverts the embed to the previous tenant's tokens. This
            // mirrors the write-side guard in saveUserObjectToLocalStorage.
            !isInIframe()
          }
          fallback={isPreviewMode ? null : <AppLoader />}
        >
          <LanguagePreferenceSync />
          <TenantLock />
          <TenantProvider
            skip={isSsoLoginRoute || isVersionRoute || isTauriOffline}
            isIframed={isInIframe()}
            currentTenant={tenantKey || ''}
            requestedTenant={tenantKeyParams || ''}
            saveCurrentTenant={saveCurrentTenant}
            saveUserTenants={saveUserTenants}
            handleTenantSwitch={async (
              tenant: string,
              saveRedirect: boolean,
              useCurrentDomain = true,
            ) => {
              console.log('[TenantProvider] handling tenant switching');
              if (!showingSharedChat)
                await handleTenantSwitch(
                  tenant,
                  saveRedirect,
                  !useCurrentDomain ? config.mentorUrl() : undefined,
                );
            }}
            saveVisitingTenant={saveVisitingTenant}
            removeVisitingTenant={removeVisitingTenant}
            saveUserTokens={saveUserTokens}
            saveTenant={saveTenant}
            username={username}
            fallback={isPreviewMode || isTauriOffline ? null : <AppLoader />}
            redirectToAuthSpa={(
              redirectTo,
              platformKey,
              logout,
              saveRedirect,
            ) => {
              // Don't redirect to auth when in Tauri offline mode
              /* istanbul ignore next -- @preserve Tauri offline guard unreachable: component returns early at L223 */
              if (isTauriOffline) {
                console.log(
                  '[Providers] Skipping TenantProvider auth redirect - Tauri offline mode',
                );
                return;
              }
              redirectToAuthSpa(redirectTo, platformKey, logout, saveRedirect);
            }}
            onAuthFailure={(reason) => {
              console.error('[TenantProvider] Auth failure:', reason);
              router.push('/error/403');
            }}
            setUseMentorProvider={setUseMentorProvider}
            onLoadPlatformPermissions={onLoadPlatformpermissions}
            skipCustomDomainCheck={
              window.location.origin === config.mentorUrl()
            }
            onTenantMismatch={() => {
              // During a switch window, a stale tab legitimately sees its old
              // route != the new session tenant. Suppress the revert so tabs
              // don't ping-pong; once the lock TTL expires and the session is
              // consistent, a real mismatch resolves normally.
              if (isTenantSwitchInProgress()) {
                console.log(
                  '[TenantProvider] Tenant mismatch during switch window — suppressing revert',
                );
                return;
              }
              console.log(
                '[TenantProvider] Tenant mismatch - redirecting to home',
              );
              // Carry embed params onto '/' so an embedded iframe isn't flipped
              // back to the full app by this hard reset (sessionStorage also
              // recovers them on the '/' load; this makes it immediate).
              window.location.href = appendEmbedContext('/');
            }}
          >
            {useMentorProvider ? (
              <MentorProvider
                skip={isSsoLoginRoute || isVersionRoute || isTauriOffline}
                redirectToAuthSpa={() => {
                  // Don't redirect to auth when in Tauri offline mode
                  /* istanbul ignore next -- @preserve Tauri offline guard unreachable: component returns early at L223 */
                  if (isTauriOffline) {
                    console.log(
                      '[Providers] Skipping MentorProvider auth redirect - Tauri offline mode',
                    );
                    return;
                  }
                  redirectToAuthSpa();
                }}
                username={username || ANONYMOUS_USERNAME}
                isAdmin={isAdmin}
                mainTenantKey={config.mainTenantKey()}
                redirectToNoMentorsPage={() => {
                  // Don't redirect when in Tauri offline mode
                  /* istanbul ignore next -- @preserve Tauri offline guard unreachable: component returns early at L223 */
                  if (isTauriOffline) return;
                  if (skipMentorCheck) return;
                  if (!embed) redirectToNoMentorsPage();
                }}
                redirectToCreateMentor={() => {
                  // Don't redirect when in Tauri offline mode
                  /* istanbul ignore next -- @preserve Tauri offline guard unreachable: component returns early at L223 */
                  if (isTauriOffline) return;
                  if (skipMentorCheck) return;
                  redirectToCreateMentor();
                }}
                redirectToMentor={(tKey: string, mId: string) => {
                  // Don't redirect when in Tauri offline mode
                  /* istanbul ignore next -- @preserve Tauri offline guard unreachable: component returns early at L223 */
                  if (isTauriOffline) return;
                  if (skipMentorCheck) return;
                  redirectToMentor(tKey, mId);
                }}
                onLoadMentorsPermissions={onLoadMentorsPermissions}
                requestedMentorId={skipMentorCheck ? undefined : mentorId}
                onAuthSuccess={() =>
                  sendMessageToParentWebsite({
                    loaded: true,
                    auth: getPerTabAuthSnapshot(),
                  })
                }
                fallback={
                  isPreviewMode || isTauriOffline ? null : <AppLoader />
                }
                handleMentorNotFound={async () => {
                  // Don't show mentor not found when in Tauri offline mode
                  /* istanbul ignore next -- @preserve Tauri offline guard unreachable: component returns early at L223 */
                  if (isTauriOffline) {
                    console.log(
                      '[Providers] Skipping mentor not found - Tauri offline mode',
                    );
                    return;
                  }
                  if (skipMentorCheck) return;
                  await handleMentorNotFound();
                }}
                onComplete={() => {
                  // Hide initial loader when mentor provider is ready
                  hideInitialLoader();

                  if (switchingMentor === 'true') {
                    const params = new URLSearchParams(searchParams);
                    params.delete('switching-mentor');

                    router.replace(`?${params.toString()}`);

                    setTimeout(() => {
                      toast.success('Agent switched successfully');
                    }, 1000);
                  }

                  // Not awaited: the paywall appears when the answer lands.
                  // Where it cannot appear (an agent preview, the compact
                  // view) no check runs, so 402s keep the credits flow.
                  void checkMentorAccess(
                    tenantKeyParams,
                    skipMentorCheck || isPreviewMode || isCompactMode
                      ? undefined
                      : mentorId,
                  );
                }}
              >
                <AppProvider>
                  {tenantAdvancedCSS && <style>{tenantAdvancedCSS}</style>}
                  {defaultEmbedCSS && (
                    <style
                      dangerouslySetInnerHTML={{
                        __html: `@import url(${defaultEmbedCSS});`,
                      }}
                    ></style>
                  )}
                  {externalCSS && <style>{externalCSS}</style>}
                  {externalJS && (
                    <Script id="mentor-custom-js" strategy="afterInteractive">
                      {externalJS}
                    </Script>
                  )}
                  {children}
                </AppProvider>
              </MentorProvider>
            ) : (
              <>{children}</>
            )}
          </TenantProvider>
        </AuthProvider>
      </WebContainersLocaleProvider>
    </SubscriptionConfigProvider>
  );
}
