'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import {
  useParams,
  useRouter,
  useSearchParams,
  usePathname,
} from 'next/navigation';
import {
  UserProfileDropdown,
  type UserProfileDropdownProps,
} from '@iblai/iblai-js/web-containers/next';
import {
  useCurrentTenant,
  useIsAdmin,
  useIsVisiting,
  useLearnerMode,
  useUserIsStudent,
  useUsername,
  useUserTenants,
  useVisitingTenant,
} from '@/hooks/use-user';
import { LearnerModeSwitch } from './learner-mode-switch';
import { TenantKeyMentorIdParams } from '@/lib/types';
import { config } from '@/lib/config';
import { publicCertificateUrl } from '@/lib/certificates';
import { getUserEmail } from '@/features/utils';
import { useAppDispatch, useAppSelector } from '@/lib/hooks';
import {
  useSubscriptionHandlerV2,
  useSubscriptionFlowV2,
} from '@iblai/iblai-js/web-utils';
import {
  handleLogout,
  isStripeActivated,
  onAccountDeleted,
  sendMessageToParentWebsite,
} from '@/lib/utils';
import { Tenant } from '@iblai/iblai-js/web-utils';
import { useTenantObjectMetadata } from '@/hooks/use-tenant-object-metadata';
import { UserApp } from '@iblai/iblai-api';
import {
  selectRbacPermissions,
  updateRbacPermissions,
} from '@/features/rbac/rbac-slice';
import { useModelDownload } from '@/hooks/use-model-download';
import { useLockedTenant } from '@/hooks/use-tenant-lock';
import { isChromeExtensionClient } from '@/lib/embed-client';
import { LOCAL_LLM_CHANGED_EVENT } from '@/hooks/use-selected-local-model';

type AccountSheetOptions = NonNullable<
  UserProfileDropdownProps['accountSheet']
>;

// `embed` = rendered inside the embedded mentor navbar. Embeds are a scoped,
// host-owned surface, so the account-management affordances (logout, and the
// instructor/learner mode switch) are hidden there — except in the Chrome
// extension's panel, which is the whole surface a person is signed in to and
// offers no way out of its own.
export function UserProfile({
  embed = false,
  accountSheet,
}: {
  embed?: boolean;
  accountSheet?: Omit<AccountSheetOptions, 'adminView'>;
} = {}) {
  const username = useUsername();
  const { isInstructorMode, toggleLearnerMode } = useLearnerMode();
  // Tauri builds pinned to a tenant hide the switcher entirely.
  const lockedTenant = useLockedTenant();
  const email = getUserEmail();
  const userIsAdmin = useIsAdmin();
  const userIsStudent = useUserIsStudent();
  const userIsVisiting = useIsVisiting();
  const params = useParams<TenantKeyMentorIdParams>();
  const tenantKey = params?.tenantKey || '';
  const mentorId = params?.mentorId || '';

  console.log('[ENVS CONFIGS]: ', { config });

  // URL sync: Billing, Monetization and Channels open from the URL
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // The URL's own `client`, not `useInChromeExtension` — that one also answers
  // true for any embed with Cowork on, and a host page with Cowork is still a
  // host page that owns its session.
  const inChromeExtension = isChromeExtensionClient(searchParams);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [activeProfileTab, setActiveProfileTab] = useState<string>('basic');
  const isClosingRef = useRef(false);

  // Open modal from URL param on mount/URL change. Stripe sends a seller back
  // from connecting their account with ?profileTab=monetization, and the chat's
  // Channels popup opens ?profileTab=connectedApps (SdkChat's openConnectedApps).
  useEffect(() => {
    // Don't reopen if we're in the process of closing
    if (isClosingRef.current) {
      return;
    }
    const tabParam = searchParams.get('profileTab');
    const opensFromUrl =
      tabParam === 'billing' ||
      tabParam === 'monetization' ||
      (tabParam === 'connectedApps' && config.enableAgentChannels());
    if (tabParam && opensFromUrl && !isProfileModalOpen) {
      setActiveProfileTab(tabParam);
      setIsProfileModalOpen(true);
    }
  }, [searchParams, isProfileModalOpen]);

  // Update URL when switching to/from the Billing or Monetization tab
  const handleTabChange = useCallback(
    (tabId: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (tabId === 'billing' || tabId === 'monetization') {
        setActiveProfileTab(tabId);
        params.set('profileTab', tabId);
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
      } else {
        // Clear URL param when leaving a tab the URL opened
        params.delete('profileTab');
        const newUrl = params.toString()
          ? `${pathname}?${params.toString()}`
          : pathname;
        router.replace(newUrl, { scroll: false });
      }
    },
    [searchParams, pathname, router],
  );

  // Handle modal open/close
  const handleModalOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        // Set flag to prevent useEffect from reopening
        isClosingRef.current = true;
        // This modal (Profile → Advanced) hosts the Local Models master toggle.
        // Notify the nav-bar on-device badge to re-read so it reverts to the
        // cloud model indicator when the user disables local models here.
        window.dispatchEvent(new Event(LOCAL_LLM_CHANGED_EVENT));
        // Clear profileTab from URL when modal closes
        const params = new URLSearchParams(searchParams.toString());
        params.delete('profileTab');
        const newUrl = params.toString()
          ? `${pathname}?${params.toString()}`
          : pathname;
        router.replace(newUrl, { scroll: false });
        setActiveProfileTab('basic');
        // Reset flag after URL update has propagated
        setTimeout(() => {
          isClosingRef.current = false;
        }, 100);
      }
      setIsProfileModalOpen(open);
    },
    [searchParams, pathname, router],
  );

  const { currentTenant, saveCurrentTenant } = useCurrentTenant();
  const { userTenants = [], saveUserTenants } = useUserTenants();

  const dispatch = useAppDispatch();
  const subscriptionFlow = useSubscriptionFlowV2();
  const { getUserSubscriptionPackage, getUserActiveAppLegacy } =
    useSubscriptionHandlerV2(subscriptionFlow);

  const [currentPlan, setCurrentPlan] = useState<string>('');
  const [userActiveApp, setUserActiveApp] = useState<UserApp | null>(null);

  const metadata = useTenantObjectMetadata(tenantKey);
  const metadataLoaded = true;

  const rbacPermissions = useAppSelector(selectRbacPermissions);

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
    onSelectFoundryModel,
  } = useModelDownload();

  // TODO: The tenant provider already handles fetching tenant metadata and
  // syncing currentTenant/userTenants for anonymous-viewable mentors. This
  // effect is commented out so we can monitor whether removing the duplicate
  // fetch causes any regressions. If nothing breaks, delete this block.
  // useEffect(() => {
  //   if (!username || !tenantKey || !mentorPublicSettings) {
  //     return;
  //   }
  //
  //   const allowsAnonymousChat = mentorPublicSettings.allow_anonymous === true;
  //   const viewableByAnyone =
  //     mentorPublicSettings.mentor_visibility ===
  //     MentorVisibilityEnum.VIEWABLE_BY_ANYONE;
  //
  //   if (!allowsAnonymousChat || !viewableByAnyone) {
  //     return;
  //   }
  //
  //   const tenantAlreadyAdded = userTenants.some(
  //     (tenant) => tenant.key === tenantKey,
  //   );
  //
  //   if (tenantAlreadyAdded) {
  //     const existingTenant = userTenants.find(
  //       (tenant) => tenant.key === tenantKey,
  //     );
  //     if (existingTenant && currentTenant?.key !== tenantKey) {
  //       saveCurrentTenant(existingTenant);
  //     }
  //     return;
  //   }
  //
  //   if (loadingTenantInfo) {
  //     return;
  //   }
  //
  //   setLoadingTenantInfo(true);
  //   fetchTenantMetadata({ tenantKey })
  //     .unwrap()
  //     .then((metadata) => {
  //       const newTenant: Tenant = {
  //         key: tenantKey,
  //         org: tenantKey,
  //         is_admin: false,
  //         platform_name: metadata?.platform_name || tenantKey,
  //         name: metadata?.platform_name || tenantKey,
  //       };
  //
  //       const updatedTenants = [...userTenants, newTenant];
  //       saveUserTenants(updatedTenants);
  //       saveCurrentTenant(newTenant);
  //     })
  //     .catch((error) => {
  //       console.error('Failed to fetch tenant metadata', error);
  //     })
  //     .finally(() => {
  //       setLoadingTenantInfo(false);
  //     });
  // }, [
  //   currentTenant?.key,
  //   fetchTenantMetadata,
  //   loadingTenantInfo,
  //   mentorId,
  //   mentorPublicSettings,
  //   saveCurrentTenant,
  //   saveUserTenants,
  //   tenantKey,
  //   userTenants,
  //   username,
  // ]);
  const { visitingTenant } = useVisitingTenant();

  const handleGetSubscriptionRelatedData = async () => {
    if (isStripeActivated(currentTenant as Tenant) && currentTenant?.is_admin) {
      getUserActiveAppLegacy().then((app) => {
        setUserActiveApp(app as unknown as UserApp);
      });
      getUserSubscriptionPackage().then((plan) => {
        if (plan) {
          const splittedPlanName = String(plan).split('-');
          setCurrentPlan(splittedPlanName[splittedPlanName.length - 1]);
        }
      });
    }
  };

  // A Tauri build pinned to a tenant has nothing to switch to.
  const hasOtherTenants =
    (userIsAdmin ||
      userTenants.some((t) => t.key !== 'main' && t.key !== tenantKey)) &&
    !lockedTenant;

  const handleProfileClick = () => {
    // Trigger subscription data fetch when profile is opened
    handleGetSubscriptionRelatedData();
  };

  const handleHelpClick = (url: string) => {
    window.open(url, '_blank');
  };

  const handleTenantUpdate = (tenant: Tenant) => {
    saveCurrentTenant(tenant);
    const updatedTenants = userTenants.map((t) => {
      if (t.key === tenant.key) {
        return tenant;
      } else {
        return t;
      }
    });
    saveUserTenants(updatedTenants);
  };

  const handleLoadGroupPermissions = (permissions: Record<string, unknown>) => {
    dispatch(updateRbacPermissions(permissions ?? {}));
  };

  // Whether this menu offers a way out at all. The panel is told, so it can
  // drop the Sign out row it keeps below the chat; it stays until then,
  // because an app that fails to load draws no menu, and one older than this
  // has a menu ending at Help.
  const showLogoutButton = !embed || inChromeExtension;

  useEffect(() => {
    if (inChromeExtension && showLogoutButton) {
      sendMessageToParentWebsite({ signOutInMenu: true });
    }
  }, [inChromeExtension, showLogoutButton]);

  // In the extension's panel the session being left is the panel's, not this
  // frame's: clearing storage here alone leaves the panel signed in and it
  // installs the same session straight back. The message goes out first so the
  // panel has it before this frame starts failing on cleared tokens.
  const signOut = () => {
    if (inChromeExtension) {
      sendMessageToParentWebsite({ signOut: true });
    }
    handleLogout();
  };

  return (
    <UserProfileDropdown
      email={email}
      mainPlatformKey={config.mainTenantKey()}
      // User data
      username={username || undefined}
      userIsAdmin={userIsAdmin}
      userIsStudent={userIsStudent}
      userIsVisiting={userIsVisiting}
      // Tenant data
      tenantKey={tenantKey || undefined}
      visitingTenant={visitingTenant}
      mentorId={mentorId || undefined}
      currentTenant={currentTenant || undefined}
      userTenants={userTenants || []}
      // Configuration
      showProfileTab={true}
      showAccountTab={false}
      showTenantSwitcher={hasOtherTenants}
      showHelpLink={true}
      showLogoutButton={showLogoutButton}
      // Always offered, deliberately: the chooser fetches its own list, and
      // the tenants this app knows about are going away. In an embed the trip
      // is handed to the host rather than navigating the iframe, so it is
      // offered there too; only a build pinned to a tenant has nowhere to go.
      showOrganizationsLink={!lockedTenant}
      showLearnerModeSwitch={!embed && userIsAdmin && tenantKey !== 'main'}
      // Customization
      helpCenterUrl={config.helpCenterUrl()}
      enableGravatarOnProfilePic={
        config.enableGravatarOnProfilePic() !== 'false'
      }
      // Callbacks
      onProfileClick={handleProfileClick}
      onTabChange={handleTabChange}
      onBillingTabRequest={handleGetSubscriptionRelatedData}
      onLogout={signOut}
      onHelpClick={handleHelpClick}
      defaultSupportPhone={config.defaultSupportPhoneNumber()}
      enableSupportPhone={config.enableSupportPhone()}
      showGradebookTab={config.enableGradebookTab()}
      certificateUrl={publicCertificateUrl}
      showChannels={config.enableAgentChannels()}
      // Modal props
      currentPlan={currentPlan}
      userActiveApp={userActiveApp}
      // Custom components
      LearnerModeSwitchComponent={LearnerModeSwitch}
      accountSheet={
        accountSheet && {
          ...accountSheet,
          adminView: { on: isInstructorMode, onChange: toggleLearnerMode },
        }
      }
      currentSPA={config.iblPlatform() || 'mentor'}
      // Additional data
      metadata={metadata}
      metadataLoaded={metadataLoaded}
      authURL={config.authUrl()}
      onTenantUpdate={handleTenantUpdate}
      currentPlatformBaseDomain={config.platformBaseDomain()}
      rbacPermissions={rbacPermissions}
      enableRbac={config.enableRBAC()}
      onLoadGroupPermissions={handleLoadGroupPermissions}
      // Local LLM props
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
      // Controlled modal state for URL sync
      isModalOpen={isProfileModalOpen}
      onModalOpenChange={handleModalOpenChange}
      defaultActiveTab={activeProfileTab}
      onAccountDeleted={() => onAccountDeleted()}
      enableMemoryTab={true}
      showConnectedApps={config.enableAgentChannels()}
    />
  );
}
