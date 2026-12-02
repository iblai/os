'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useParams, usePathname, useSearchParams } from 'next/navigation';

import {
  PenSquare,
  LineChart,
  ChevronDown,
  Menu,
  User,
  Bot,
  HardDrive,
  GitFork,
} from 'lucide-react';

import {
  CategorizedDropdownMenu,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  type CategoryConfig,
  type CategorizedItem,
} from '@iblai/iblai-js/web-containers';
import { Button } from '@/components/ui/button';
import { useNavigate } from '@/hooks/user-navigate';
import { TooltipProvider } from '@/components/ui/tooltip';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  ChatPrivacyToggle,
  CreditBalance,
  MasterAgent,
  NotificationDropdown,
  YourActivityButton,
} from '@iblai/iblai-js/web-containers';
import { UserProfileModal } from '@iblai/iblai-js/web-containers/next';
import { CreateMentorModal } from '@/components/modals/create-mentor-modal';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { LLMProviderSelectionModal } from '@/components/modals/llm-provider-selection-modal';
import { AgentModelSelector } from './agent-model-selector';
import { useCodeAgent } from '@/components/chat-input-form/code-agents';
import {
  useGetMentorSettingsQuery,
  useForkMentorMutation,
  useEditMentorMutation,
} from '@iblai/iblai-js/data-layer';
import {
  useCurrentTenant,
  useIsAdmin,
  useIsVisiting,
  useUserIsStudent,
  useUsername,
  useUserIsOnTrial,
} from '@/hooks/use-user';
import { getUserEmail, getUserName } from '@/features/utils';
import { MODALS, UserType } from '@/lib/constants';
import { ProjectPageParams, TenantKeyMentorIdParams } from '@/lib/types';
import { AuthModal } from '@/components/modals/auth-modal';

import {
  cn,
  isLoggedIn,
  isStripeActivated,
  redirectToAuthSpa,
  redirectToAuthSpaJoinTenant,
} from '@/lib/utils';
import { UserProfile } from './user-profile';
import { TOUR_TARGET } from '@/components/product-tour/tour-targets';
import { useSidebar } from '@/components/ui/sidebar';
import { LearnerModeSwitch } from './learner-mode-switch';
// import { useAdvancedChat } from '@iblai/iblai-js/web-utils';
import { useShowFreeTrialDialog } from '@iblai/iblai-js/web-utils';
import { useAccessingPublicRoute } from '@/hooks/use-anonymous-mentor';
import { useEmbedMode } from '@/hooks/use-embed-mode';
import { EmbedNavBar } from './embed-nav-bar';
import eventBus, { RemoteEvents } from '@/lib/eventBus';
import { useAppDispatch, useAppSelector } from '@/lib/hooks';
import {
  analyticsActions,
  selectSelectedMentor,
} from '@/features/analytics/slice';
import { useMentorSettings } from '@/hooks/use-mentors/use-mentor-settings';
import {
  localModelDisplayName,
  useLlmDisplayName,
  useLlmProviderCatalogue,
} from '@iblai/iblai-js/web-containers';
import { config } from '@/lib/config';
import { publicCertificateUrl } from '@/lib/certificates';
import { MentorVisibilityEnum } from '@iblai/iblai-api';
import { toast } from 'sonner';
import { useModelDownload } from '@/hooks/use-model-download';
import {
  useSelectedLocalModel,
  LOCAL_LLM_CHANGED_EVENT,
} from '@/hooks/use-selected-local-model';
import {
  useMentorSegments,
  MENTOR_SEGMENT_NAV_CATEGORIES,
  type MentorSegment,
} from '@/hooks/use-mentor-segments';
import {
  isTauriOfflineMode,
  isOfflineServerOrigin,
} from '@/hooks/use-tauri-offline';
import { isTauriApp } from '@/types/tauri';
import { chatActions, Tenant } from '@iblai/iblai-js/web-utils';

/**
 * Nav-only "New Chat" entry. Always shown — it has no permissioned content,
 * just dispatches an event bus message — so it lives outside MENTOR_SEGMENTS
 * and skips the filter pipeline entirely.
 *
 * Exported so unit tests can verify it appears in the dropdown without
 * having to know its identity through label-matching.
 */
export const NEW_CHAT_NAV_ITEM = {
  value: 'new-chat',
  label: 'New Chat',
  icon: PenSquare,
} as const;

/**
 * Nav-only "Analytics" entry. Not a mentor segment (doesn't render as a tab
 * in EditMentorModal), but its visibility obeys the same RBAC + visibility +
 * user-type rules as the segments. The hook's `isSegmentVisible` predicate
 * is reused so the rules stay in one place.
 *
 * Exported so unit tests can run the same filter pipeline against it.
 */
export const ANALYTICS_NAV_ITEM: MentorSegment = {
  value: 'analytics',
  label: 'Analytics',
  labelKey: 'analytics',
  icon: LineChart,
  userTypes: [UserType.FREE_TRIAL, UserType.ADMIN],
  rbacResource: (mentorDbId) => `/mentors/${mentorDbId}/#view_analytics`,
  permissionFieldsCheck: [],
  mentorVisibility: [
    MentorVisibilityEnum.VIEWABLE_BY_TENANT_ADMINS,
    MentorVisibilityEnum.VIEWABLE_BY_TENANT_STUDENTS,
  ],
  navCategory: 'activity',
};

export function NavBar() {
  const t = useTranslations('navBarIndex');
  // While Code runs on Codex or Claude Code, the top-left shows that agent's
  // own model list instead of the mentor's LLM (which neither agent uses).
  const codeAgent = useCodeAgent();
  // Segment labels + category titles live in the shared `header` namespace
  // (same keys header.tsx uses) so both nav surfaces stay in sync.
  const tHeader = useTranslations('header');
  const [openModal, setOpenModal] = React.useState(false);
  const dispatch = useAppDispatch();
  const selectedAnalyticsMentor = useAppSelector(selectSelectedMentor);
  const isAccessingPublicRoute = useAccessingPublicRoute();
  const { tenantKey, mentorId } = useParams<TenantKeyMentorIdParams>();
  const { projectId } = useParams<ProjectPageParams>();
  const username = useUsername();
  const isAdmin = useIsAdmin();
  const userEmail = getUserEmail();
  const userIsStudent = useUserIsStudent();
  const userIsOnTrial = useUserIsOnTrial();
  // Live admin signal — `useIsAdmin` reads `currentTenant.is_admin` from
  // localStorage (static), `useUserIsStudent` subscribes to the Redux
  // user slice that the User/Admin nav-bar toggle writes to. Combining
  // them gives "admin AND currently in admin mode" — so flipping the
  // toggle in the navbar immediately hides admin-only chrome like the
  // CreditBalance / Billing icon and the sidebar admin items.
  const isLiveAdmin = isAdmin && !userIsStudent;
  const canViewCreditCoinComponent = isLiveAdmin || userIsOnTrial;
  const { executeWithTrialCheck } = useShowFreeTrialDialog();

  // Check if we're in Tauri offline mode - skip API calls if so
  const isTauriOffline =
    isOfflineServerOrigin() || (isTauriApp() && isTauriOfflineMode());

  const { data: mentorSettings } = useGetMentorSettingsQuery(
    {
      mentor: mentorId,
      org: tenantKey,
      // @ts-ignore
      userId: username ?? '',
    },
    {
      skip: !mentorId || !tenantKey || !username || isTauriOffline,
    },
  );

  const { data: mentorSettingsCombinedPublicAndPrivate } = useMentorSettings();

  const requiresLoginForChat =
    mentorSettingsCombinedPublicAndPrivate?.mentorVisibility ===
      MentorVisibilityEnum.VIEWABLE_BY_ANYONE &&
    mentorSettingsCombinedPublicAndPrivate?.allowAnonymous === false;

  const loginButtonLabel = requiresLoginForChat ? t('logIn') : t('logIn');

  const handleLoginClick = React.useCallback(() => {
    if (requiresLoginForChat && tenantKey) {
      redirectToAuthSpaJoinTenant(tenantKey, undefined, true);
      return;
    }

    console.log(
      '[auth-redirect] User login from navbar without tenant key or login not required',
    );
    redirectToAuthSpa(undefined, undefined, undefined, true, true);
  }, [requiresLoginForChat, tenantKey]);

  const {
    openEditMentorModal,
    showCreateMentorModal,
    closeCreateMentorModal,
    navigateToAnalytics,
    navigateToMentor,
    navigateToHome,
    getUpdatedModalStack,
    navigateToNotifications,
  } = useNavigate();
  const [isProviderSelectionOpen, setIsProviderSelectionOpen] =
    React.useState(false);

  const userIsVisiting = useIsVisiting();

  const { filteredSegments } = useMentorSegments();

  // Provider logos come from the backend's LLM catalogue (matched on the
  // provider key settings persist); a provider it does not list renders the
  // icon fallback below. Only admins see the model badge, so only they
  // subscribe to the catalogue -- the same entry the model picker fills.
  const canChooseLlm = isAdmin && !userIsStudent;
  const resolveLlmProvider = useLlmProviderCatalogue({
    org: canChooseLlm ? tenantKey : null,
    userId: username,
    mentorId,
  });
  const llmProviderDetails = resolveLlmProvider(
    mentorSettingsCombinedPublicAndPrivate?.llmProvider,
  );

  const { toggleSidebar, open: openSidebar, isMobile } = useSidebar();

  const [isUserProfileOpen, setIsUserProfileOpen] = React.useState(false);
  const [isCreditsOpen, setIsCreditsOpen] = React.useState(false);
  const embedMode = useEmbedMode();

  // Local LLM download hook for Tauri app
  const {
    isAvailable: isLocalLLMAvailable,
    state: localLLMState,
    ollamaStatus,
    systemMemory,
    startDownload,
    cancelDownload,
    installOllama,
    stopManager,
    installFoundry,
    checkStatus,
    resetState,
    isUsingFoundry,
    foundryModels,
    selectedFoundryModel,
    foundryStatus,
    foundryStatusLoaded,
    onSelectFoundryModel,
  } = useModelDownload();

  // Active on-device (local) model, if any. Shown top-left in place of the cloud
  // model while local mode is on (chat routes to the local model then, so the
  // cloud model would be misleading). Reactive to picks + the master toggle.
  const selectedLocal = useSelectedLocalModel();
  const localModelLogo = selectedLocal.model
    ? resolveLlmProvider(selectedLocal.model.provider).logo
    : '';
  const localModelName =
    selectedLocal.model?.name ??
    (selectedLocal.modelId ? localModelDisplayName(selectedLocal.modelId) : '');
  // Admins (non-students) can switch the mentor's LLM; for them the on-device
  // badge doubles as the entry point to the model picker (mirrors the cloud
  // selector's gate). Others get a plain, non-interactive indicator.
  const localModelBadgeInner = (
    <>
      <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-white">
        {localModelLogo ? (
          <Image
            src={localModelLogo}
            alt={`${localModelName} model logo`}
            className="h-5 w-5 object-contain"
            height={32}
            width={32}
            loading="lazy"
          />
        ) : (
          <HardDrive className="h-4 w-4 text-[#646464]" />
        )}
      </div>
      <span className="hidden max-w-[150px] overflow-hidden text-ellipsis whitespace-nowrap sm:block">
        {localModelName}
      </span>
      <span className="hidden flex-shrink-0 items-center gap-1 rounded-full bg-[#F5F8FF] px-2 py-0.5 text-[11px] font-medium text-[#38A1E5] md:inline-flex">
        <HardDrive className="h-3 w-3" aria-hidden="true" />
        {t('onDevice')}
      </span>
      {canChooseLlm && <ChevronDown className="h-4 w-4 text-gray-500" />}
    </>
  );

  console.log('[NavBar] After useModelDownload:', {
    isLocalLLMAvailable,
    foundryStatus,
    foundryStatusLoaded,
    isUsingFoundry,
    hasFoundryStatus: foundryStatus !== undefined,
    foundryStatusIsNull: foundryStatus === null,
    foundryStatusKeys: foundryStatus ? Object.keys(foundryStatus) : 'null',
  });

  // Log whenever foundryStatus changes
  React.useEffect(() => {
    console.log('[NavBar] foundryStatus changed:', {
      foundryStatus,
      foundryStatusLoaded,
      isNull: foundryStatus === null,
      keys: foundryStatus ? Object.keys(foundryStatus) : 'null',
    });
  }, [foundryStatus, foundryStatusLoaded]);

  // Log when modal is open with foundryStatus
  React.useEffect(() => {
    if (isUserProfileOpen) {
      console.log('[NavBar] Modal is open, current foundryStatus:', {
        foundryStatus,
        foundryStatusLoaded,
        isUsingFoundry,
        hasFoundryStatus: foundryStatus !== undefined && foundryStatus !== null,
      });
    }
  }, [isUserProfileOpen, foundryStatus, foundryStatusLoaded, isUsingFoundry]);

  const { currentTenant } = useCurrentTenant();

  const [forkMentor, { isLoading: isForkingMentor }] = useForkMentorMutation();

  const [editMentor] = useEditMentorMutation();
  const searchParams = useSearchParams();
  const hideNavbarRaw = searchParams.get('hide-navbar');
  const hideNavbar = hideNavbarRaw === '1' || hideNavbarRaw === 'true';

  const handleModifyMentor = async () => {
    if (!tenantKey || !mentorId || !username) {
      toast.error(t('unableToModifyAgent'));
      return;
    }
    try {
      const forkedMentor = await forkMentor({
        mentor: mentorId,
        // @ts-expect-error org is not part of the useForkMentorMutation Query definition
        org: mentorSettings?.platform_key,
        userId: username ?? '',
        requestBody: {
          new_mentor_name: `Copy of ${selectedMentorName}`,
          destination_platform_key: tenantKey,
          clone_documents: mentorSettings?.forkable_with_training_data,
        },
      }).unwrap();
      if (
        // @ts-expect-error settings is not part of the forkedMentor object
        forkedMentor?.settings?.mentor_visibility ===
        MentorVisibilityEnum.VIEWABLE_BY_ANYONE
      ) {
        await editMentor({
          // @ts-expect-error mentor is not part of the useEditMentorMutation Query definition
          mentor: forkedMentor.unique_id,
          org: tenantKey,
          userId: username ?? '',
          formData: {
            mentor_visibility: MentorVisibilityEnum.VIEWABLE_BY_TENANT_STUDENTS,
          },
        }).unwrap();
      }
      //REDIRECT TO THE NEW MENTOR
      toast.success(t('agentForkedSuccess'));
      const newStack = getUpdatedModalStack(
        MODALS.EDIT_MENTOR.name,
        MODALS.EDIT_MENTOR.tabs.settings,
        forkedMentor.unique_id,
      );
      navigateToMentor(
        // @ts-expect-error mentor is not part of the useEditMentorMutation Query definition
        forkedMentor.unique_id,
        `modal=${JSON.stringify(newStack)}`,
      );
    } catch (error) {
      toast.error(t('failedToModifyAgent'));
      // console.error(JSON.stringify(error));;
    }
  };

  const selectedMentorName =
    mentorSettingsCombinedPublicAndPrivate?.mentorName || '';
  // Settings persist the model's wire key; its label lives in `llm_config`,
  // with the catalogue and a key-tidying fallback behind it. Without this the
  // badge disagrees with the model picker for every provider -- the picker
  // says "Claude Haiku 4.5" where the key reads `claude-haiku-4-5-20251001`.
  const selectedMentorCategory = useLlmDisplayName({
    llmName: mentorSettingsCombinedPublicAndPrivate?.llmName,
    llmConfig: mentorSettingsCombinedPublicAndPrivate?.llmConfig,
    org: tenantKey,
    userId: username,
    mentorId,
  });

  // Map MentorSegment → SDK CategorizedItem. The SDK's
  // `CategorizedDropdownMenu` owns the column / mobile-accordion layout
  // and the in-section state — we just hand it items + per-category
  // metadata. New Chat is a `topAction` and Modify (fork) is a
  // `footerAction`, both rendered outside the category columns.
  const categorizedDropdownItems = React.useMemo<CategorizedItem[]>(() => {
    // `analytics` is now a canonical segment in `MENTOR_SEGMENTS` (Activity
    // category), so `filteredSegments` already includes it — no need to append
    // the legacy ad-hoc `ANALYTICS_NAV_ITEM`. Clicking it is still routed to
    // the full-page analytics view in `handleSegmentClick` below.
    return filteredSegments
      .filter((s) => s.navCategory)
      .map((s) => ({
        value: s.value,
        label: tHeader(s.labelKey),
        icon: s.icon,
        category: s.navCategory,
      }));
  }, [filteredSegments, tHeader]);

  const showForkButton =
    !userIsStudent &&
    !(isAdmin && tenantKey === config.mainTenantKey()) &&
    mentorSettings?.mentor_visibility ===
      MentorVisibilityEnum.VIEWABLE_BY_ANYONE &&
    // @ts-ignore
    mentorSettings?.platform_key === config.mainTenantKey() &&
    mentorSettings?.forkable;

  // New Chat is always present as a quick action, so the dropdown trigger
  // is effectively always rendered.
  const hasDropdownItems = true;

  const FORK_ACTION_VALUE = 'fork-mentor';

  const pathname = usePathname();
  const isPromptGalleryPage = pathname.includes('/prompt-gallery');
  const isWorkflowsPage = /\/workflows\/[^/]+\/?$/.test(pathname);
  // The tenant-scoped Projects index (/platform/<tenant>/projects) is not a chat
  // surface, so chat-only nav controls (e.g. the LLM provider selector) are hidden
  // there. The project chat route (/platform/<tenant>/projects/<id>/<mentorId>) is
  // still a chat page and keeps them.
  const isProjectsIndexPage = /\/projects\/?$/.test(pathname);
  // Tenant-wide analytics (/platform/<tenant>/analytics[/<tab>]) has no agent in
  // the URL, so the chat-only controls — LLM selector, on-device model badge,
  // Incognito chip — would render with nothing to act on. Anchored on the
  // third segment so the per-agent section (/platform/<tenant>/<mentorId>/
  // analytics) keeps full navbar parity (issue #2248).
  const isTenantAnalyticsPage = /^\/platform\/[^/]+\/analytics(\/|$)/.test(
    pathname,
  );
  // Notifications is an inbox, not a chat surface — the same holds whether it
  // is reached tenant-scoped (/platform/<tenant>/notifications), per-agent
  // (/platform/<tenant>/<mentorId>/notifications) or on a single
  // notification's detail route, so all three drop the chat-only controls.
  const isNotificationsPage = pathname.includes('/notifications');
  const isOnChatPage =
    !isPromptGalleryPage &&
    !pathname.includes('/explore') &&
    !isWorkflowsPage &&
    !isProjectsIndexPage &&
    !isTenantAnalyticsPage &&
    !isNotificationsPage;
  // Narrower than `isOnChatPage`: whether the chat component (the only
  // `RemoteEvents.newChat` listener) is actually mounted on this route.
  // Mirrors `isChatPage` in the sidebar so both "New Chat" affordances agree.
  const isChatRoute = /\/platform\/[^/]+\/[^/]+$/.test(pathname) || !!projectId;

  const handleSegmentClick = (value: string) => {
    if (value === NEW_CHAT_NAV_ITEM.value) {
      // Off a chat route (e.g. /analytics) the `newChat` event has no
      // listener, so route home first and let the chat slice start the new
      // session on arrival — same approach as the sidebar's `startNewChat`.
      if (isChatRoute) {
        eventBus.emit(RemoteEvents.newChat);
      } else {
        navigateToHome();
        dispatch(chatActions.setShouldStartNewChat(true));
      }
      return;
    }
    if (value === ANALYTICS_NAV_ITEM.value) {
      executeWithTrialCheck(navigateToAnalytics);
      return;
    }
    if (value === FORK_ACTION_VALUE) {
      executeWithTrialCheck(handleModifyMentor);
      return;
    }
    openEditMentorModal(value);
  };

  React.useEffect(() => {
    if (mentorSettingsCombinedPublicAndPrivate?.mentorUniqueId) {
      dispatch(
        analyticsActions.setSelectedMentor({
          slug: mentorSettingsCombinedPublicAndPrivate?.mentorSlug ?? '',
          name: mentorSettingsCombinedPublicAndPrivate?.mentorName ?? '',
          profileImage:
            mentorSettingsCombinedPublicAndPrivate?.profileImage ?? '',
          id: mentorSettingsCombinedPublicAndPrivate?.mentorDbId ?? '',
        }),
      );
    }
  }, [mentorSettingsCombinedPublicAndPrivate?.mentorUniqueId]);

  const handleCloseModal = () => {
    setOpenModal(false);
  };

  const handleViewNotifications = React.useCallback(
    (notificationId?: string) => {
      navigateToNotifications(notificationId);
    },
    [navigateToNotifications],
  );

  const visibleToLoggedInUsersOnly = !isAccessingPublicRoute || isLoggedIn();

  const creditBalanceComponentIsDisplayed =
    !embedMode &&
    visibleToLoggedInUsersOnly &&
    isStripeActivated(currentTenant as Tenant) &&
    canViewCreditCoinComponent &&
    isLoggedIn();

  if (hideNavbar) {
    return <></>;
  }
  if (embedMode) {
    return (
      <EmbedNavBar
        isMobile={isMobile}
        isAnonymousMentor={isAccessingPublicRoute}
        toggleSidebar={toggleSidebar}
        openSidebar={openSidebar}
        mentorName={selectedMentorName}
        profileImage={
          mentorSettingsCombinedPublicAndPrivate?.profileImage ?? ''
        }
        tenantKey={tenantKey}
        mentorId={mentorId}
      />
    );
  }

  return (
    <>
      <nav className="z-10 mb-4 flex h-16 items-center border-b border-[#D0E0FF] bg-white pr-4">
        <div className="flex items-center max-md:min-w-0">
          {/* Add drawer toggle button for tablet view */}
          {isMobile && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="ml-4 cursor-pointer"
                    onClick={toggleSidebar}
                    aria-label={
                      openSidebar ? t('closeSidebar') : t('openSidebar')
                    }
                    data-testid="(Close|Open) sidebar"
                  >
                    <Menu className="h-5 w-5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="ibl-tooltip-content" side="right">
                  {t('toggleSidebar')}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}

          <div className="flex items-center pl-2 max-md:min-w-0 md:pl-4">
            {/* Code on Codex / Claude Code: the agent's own model picker takes
                the top-left; the cloud selector and the on-device badge below
                step aside (the same `!codeAgent` guard on both). */}
            {isOnChatPage && codeAgent && (
              <AgentModelSelector key={codeAgent} backend={codeAgent} />
            )}
            {/* On-device (local) model indicator. Shown while local mode is on;
                it replaces the cloud model selector below (hidden via the same
                `selectedLocal.isLocal` condition). For users who can switch LLMs
                it is ALSO the entry point to the model picker — click to open it
                and choose a different model (cloud or local) without first
                disabling local mode. */}
            {isOnChatPage && !codeAgent && selectedLocal.isLocal && (
              <Tooltip>
                <TooltipTrigger asChild>
                  {canChooseLlm ? (
                    <button
                      type="button"
                      className="mr-2 flex cursor-pointer items-center gap-1.5 text-sm font-medium text-[#646464] transition-colors hover:text-[#484848]"
                      onClick={() =>
                        !userIsVisiting && setIsProviderSelectionOpen(true)
                      }
                      aria-label={`Change model, on-device model in use: ${localModelName}`}
                      data-testid="local-model-indicator"
                    >
                      {localModelBadgeInner}
                    </button>
                  ) : (
                    <div
                      className="mr-2 flex items-center gap-1.5 text-sm font-medium text-[#646464]"
                      aria-label={`On-device model in use: ${localModelName}`}
                      data-testid="local-model-indicator"
                    >
                      {localModelBadgeInner}
                    </div>
                  )}
                </TooltipTrigger>
                <TooltipContent className="ibl-tooltip-content" side="bottom">
                  {canChooseLlm
                    ? `On-device: ${localModelName} — click to change model`
                    : `On-device model in use — ${localModelName}`}
                </TooltipContent>
              </Tooltip>
            )}

            {isOnChatPage &&
              !codeAgent &&
              isAdmin &&
              !userIsStudent &&
              !selectedLocal.isLocal && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      className="flex cursor-pointer items-center gap-1 text-sm font-medium text-[#646464] transition-colors hover:text-[#484848]"
                      onClick={() =>
                        !userIsVisiting && setIsProviderSelectionOpen(true)
                      }
                      aria-label={t('llmModelSelector')}
                    >
                      <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-white">
                        {llmProviderDetails?.logo ? (
                          <Image
                            src={llmProviderDetails.logo}
                            alt={`${selectedMentorCategory} model logo`}
                            className="h-5 w-5 object-contain"
                            height={32}
                            width={32}
                            loading="lazy"
                          />
                        ) : (
                          <Bot />
                        )}
                      </div>
                      <span
                        className={cn(
                          // Hidden below sm; the name is shown in the tooltip.
                          'hidden max-w-[150px] overflow-hidden text-ellipsis whitespace-nowrap sm:block',
                          creditBalanceComponentIsDisplayed
                            ? 'max-w-[100px] md:max-w-[150px]'
                            : '',
                        )}
                      >
                        {selectedMentorCategory}
                      </span>
                      {!userIsStudent && (
                        <ChevronDown className="h-4 w-4 text-gray-500" />
                      )}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="ibl-tooltip-content" side="bottom">
                    {selectedMentorCategory ||
                      (isAdmin ? t('selectModel') : selectedMentorName)}
                  </TooltipContent>
                </Tooltip>
              )}

            {!pathname.includes('/explore') &&
              !isWorkflowsPage &&
              mentorId &&
              (isPromptGalleryPage ? (
                <div className="flex items-center gap-1 text-sm font-medium text-[#646464]">
                  <Avatar className="mr-1 h-5 w-5">
                    <AvatarImage
                      src={selectedAnalyticsMentor?.profileImage ?? ''}
                      alt={selectedAnalyticsMentor?.name ?? ''}
                    />
                    <AvatarFallback>
                      {selectedAnalyticsMentor?.name?.substring(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  <span>{selectedAnalyticsMentor?.name}</span>
                </div>
              ) : hasDropdownItems ? (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[#646464] transition-colors hover:text-[#484848]"
                    asChild
                  >
                    <Button
                      variant="ghost"
                      className="flex cursor-pointer items-center gap-1 max-md:min-w-0 max-md:shrink"
                      aria-label={t('selectedAgentDropdownButton')}
                    >
                      <User className="h-4 w-4 text-[#646464]" />
                      <span className="max-md:min-w-0 max-md:truncate">
                        {selectedMentorName}
                      </span>
                      <ChevronDown className="h-4 w-4 text-gray-500" />
                    </Button>
                  </DropdownMenuTrigger>
                  {/*
                    Intrinsic width: with the SDK's
                    `grid-template-columns: repeat(N, minmax(11rem, 1fr))`,
                    each visible column claims its 11rem and the popup
                    grows only as wide as the visible category count
                    needs. `min-w` keeps a sane width when only the top
                    action is visible; `max-w-[90vw]` + `max-h-[80vh]`
                    + `overflow-y-auto` keep the popup inside small
                    viewports for users with long item lists.
                  */}
                  <DropdownMenuContent
                    align="start"
                    className="max-h-[80vh] w-auto max-w-[90vw] min-w-[260px] overflow-y-auto rounded-md border border-gray-200 bg-white p-2 shadow-lg"
                  >
                    <CategorizedDropdownMenu
                      categories={
                        MENTOR_SEGMENT_NAV_CATEGORIES.map((c) => ({
                          key: c.key,
                          title: tHeader(c.titleKey),
                        })) as ReadonlyArray<CategoryConfig>
                      }
                      items={categorizedDropdownItems}
                      onItemSelect={handleSegmentClick}
                      topAction={{
                        value: NEW_CHAT_NAV_ITEM.value,
                        label: t('newChat'),
                        icon: NEW_CHAT_NAV_ITEM.icon,
                      }}
                      footerAction={
                        showForkButton
                          ? {
                              value: FORK_ACTION_VALUE,
                              label: t('modify'),
                              icon: GitFork,
                              disabled: isForkingMentor,
                            }
                          : undefined
                      }
                    />
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Button
                  variant="ghost"
                  className="flex items-center gap-1 text-sm font-medium text-[#646464] max-md:min-w-0 max-md:shrink"
                  aria-label={t('selectedAgent')}
                >
                  <User className="h-4 w-4 text-[#646464]" />
                  <span className="max-md:min-w-0 max-md:truncate">
                    {selectedMentorName}
                  </span>
                </Button>
              ))}

            {/* Tenant-wide analytics has no agent in the URL, so the agent
                dropdown above never renders there. The section title stands in
                for it, naming what the page is reporting on. */}
            {isTenantAnalyticsPage && (
              <span className="text-md pl-0 font-semibold text-[#484848] md:pl-[18px]">
                {tHeader('analytics')}
              </span>
            )}
          </div>
        </div>

        <div className="ml-auto flex items-center gap-0 xl:gap-6">
          {visibleToLoggedInUsersOnly && isAdmin && !userIsVisiting && (
            <div className="hidden items-center gap-2 xl:flex">
              <span
                className={cn(
                  'text-sm',
                  userIsStudent ? 'font-semibold' : 'text-gray-500',
                )}
              >
                {t('user')}
              </span>
              <LearnerModeSwitch />
              <span
                className={cn(
                  'text-sm',
                  userIsStudent ? 'text-gray-500' : 'font-semibold',
                )}
              >
                {t('admin')}
              </span>
            </div>
          )}
          <div className="flex items-center gap-2">
            {creditBalanceComponentIsDisplayed && (
              <CreditBalance
                tenant={tenantKey}
                enabled={true}
                redirectUrl={window.location.origin}
                mainPlatformKey={config.mainTenantKey()}
                currentUserEmail={getUserEmail()}
                username={getUserName()}
                open={isCreditsOpen}
                onOpenChange={setIsCreditsOpen}
                sheet={isMobile}
              />
            )}
            {visibleToLoggedInUsersOnly &&
              isLoggedIn() &&
              tenantKey &&
              username && (
                <YourActivityButton org={tenantKey} username={username} />
              )}
            {isOnChatPage && visibleToLoggedInUsersOnly && tenantKey && (
              <div
                data-tour={TOUR_TARGET.privacyMode}
                className="flex empty:hidden"
              >
                <ChatPrivacyToggle
                  org={tenantKey}
                  userId={username ?? ''}
                  mentor={mentorId}
                  className="inline-flex max-md:[&>span]:hidden"
                />
              </div>
            )}
            {!embedMode && isLoggedIn() && (
              <MasterAgent className="max-md:hidden" />
            )}
            {!embedMode && visibleToLoggedInUsersOnly && (
              <NotificationDropdown
                org={tenantKey}
                userId={username ?? ''}
                isAdmin={isAdmin}
                onViewNotifications={handleViewNotifications}
                className="max-md:hidden"
              />
            )}
            {visibleToLoggedInUsersOnly && (
              <div data-tour={TOUR_TARGET.profile} className="flex">
                <UserProfile
                  accountSheet={{
                    showActivity: isLoggedIn(),
                    showAssistant: isLoggedIn(),
                    onCreditsClick: creditBalanceComponentIsDisplayed
                      ? () => setIsCreditsOpen(true)
                      : undefined,
                    onNotificationsClick: () => handleViewNotifications(),
                  }}
                />
              </div>
            )}
          </div>

          {!isLoggedIn() && (
            <div className="flex gap-x-2">
              <Button className="ibl-button-primary" onClick={handleLoginClick}>
                {loginButtonLabel}
              </Button>
              <Button onClick={handleLoginClick} variant="outline">
                {t('signUpForFree')}
              </Button>
            </div>
          )}
        </div>
      </nav>

      {/* MODALS */}
      {isProviderSelectionOpen && (
        <LLMProviderSelectionModal
          isOpen={isProviderSelectionOpen}
          onClose={() => setIsProviderSelectionOpen(false)}
        />
      )}
      {showCreateMentorModal && (
        <CreateMentorModal
          isOpen={showCreateMentorModal}
          onClose={closeCreateMentorModal}
        />
      )}
      {isUserProfileOpen && (
        <UserProfileModal
          isOpen={isUserProfileOpen}
          onClose={() => {
            setIsUserProfileOpen(false);
            // Profile → Advanced hosts the Local Models master toggle; re-read on
            // close so the nav-bar on-device badge reflects an enable/disable.
            window.dispatchEvent(new Event(LOCAL_LLM_CHANGED_EVENT));
          }}
          params={{
            tenantKey,
            mentorId,
            isAdmin,
          }}
          email={userEmail}
          mainPlatformKey={config.mainTenantKey()}
          useGravatarPicFallback={
            config.enableGravatarOnProfilePic() !== 'false'
          }
          currentSPA={config.iblPlatform() || 'mentor'}
          authURL={config.authUrl()}
          currentPlatformBaseDomain={config.platformBaseDomain()}
          defaultSupportPhone={config.defaultSupportPhoneNumber()}
          certificateUrl={publicCertificateUrl}
          localLLMProps={{
            isAvailable: isLocalLLMAvailable,
            state: localLLMState,
            ollamaStatus,
            systemMemory,
            isUsingFoundry,
            foundryModels,
            selectedFoundryModel,
            foundryStatus,
            onStartDownload: startDownload,
            onCancelDownload: cancelDownload,
            onInstallOllama: installOllama,
            onStopManager: stopManager,
            onInstallFoundry: installFoundry,
            onCheckStatus: checkStatus,
            onResetState: resetState,
            onSelectFoundryModel,
          }}
        />
      )}
      {openModal && (
        <AuthModal
          isOpen={openModal}
          onClose={handleCloseModal}
          tenantKey={tenantKey ?? ''}
        />
      )}
    </>
  );
}
