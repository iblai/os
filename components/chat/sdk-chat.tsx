'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMessages } from 'next-intl';
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from 'next/navigation';
import * as Sentry from '@sentry/nextjs';
import {
  Chat,
  setChatMarkdownTelemetry,
  type ChatConfig,
  type ChatLabels,
} from '@iblai/iblai-js/web-containers/next';
import {
  selectSessionId,
  wasRecent402,
  useShowFreeTrialDialog,
} from '@iblai/iblai-js/web-utils';

import {
  CodeApprovalsButton,
  useApprovalMode,
  useApprovalsOffered,
} from '@/components/chat-input-form/code-approvals-button';
import { CodingModeButton } from '@/components/chat-input-form/coding-mode-button';
import { useApprovalModeChoice } from '@/components/chat-input-form/use-approval-mode-choice';
import { useServiceWorker } from '@/components/service-worker-provider';
import { useAccessingPublicRoute } from '@/hooks/use-anonymous-mentor';
import {
  getMonetizationAccessStatus,
  requestMonetizationPaywall,
} from '@/hooks/monetization/access-gate';
import { usePaywallAware402ErrorCheck } from '@/hooks/monetization/use-paywall-aware-402';
import { useEmbedMode } from '@/hooks/use-embed-mode';
import { useInExtensionPanel } from '@/hooks/use-in-extension-panel';
import { useSkillRecordingContext } from '@/providers/skill-recording-provider';
import { useCodeShownHere } from '@/hooks/use-code-shown-here';
import { useMentorSettings } from '@/hooks/use-mentors/use-mentor-settings';
import { useOpencodeSkillSync } from '@/hooks/use-opencode-skill-sync';
import { useDmToken } from '@/hooks/use-tokens';
import {
  useUsername,
  useUserIsStudent,
  useUserTenants,
  useVisitingTenant,
} from '@/hooks/use-user';
import { useNavigate } from '@/hooks/user-navigate';
import { useClientToolsEnabled } from '@/hooks/use-client-tools-enabled';
import { config as appConfig } from '@/lib/config';
import { isAppInBackground, playAttentionChime } from '@/lib/attention-chime';
import eventBus from '@/lib/eventBus';
import { useAppSelector } from '@/lib/hooks';
import { TenantKeyMentorIdParams } from '@/lib/types';
import {
  isInIframe,
  redirectToAuthSpa,
  redirectToAuthSpaJoinTenant,
} from '@/lib/utils';
import { htmlToMarkdown, markdownToHtml } from '@/lib/markdown-engine';
import { saveFile } from '@/lib/save-file';
import { isTauriApp, isTauriPhone } from '@/types/tauri';

// The SDK chat renders messages with its own port of the OS markdown renderer;
// its KaTeX / unconverted-LaTeX telemetry keeps reporting to the OS Sentry.
setChatMarkdownTelemetry(Sentry);

/**
 * The next-intl namespaces the chat surface renders. Their messages are handed
 * to the SDK `Chat` as `labels`, so every locale reads exactly as before.
 */
export const CHAT_LABEL_NAMESPACES = [
  'chatAiMessageBubble',
  'chatAiMessageCopy',
  'chatAiMessageDownload',
  'chatAiMessageRating',
  'chatAiMessageReportInappropriateContent',
  'chatAiMessageShare',
  'chatCodePermissionCard',
  'chatComposer',
  'chatIndex',
  'chatInputFormCameraCaptureDialog',
  'chatInputFormFileAttachmentsList',
  'chatInputFormInsideButtons',
  'chatInputFormMemoryMenu',
  'chatInputFormScreenSharingButton',
  'chatInputFormUploadMenu',
  'chatInputFormVoiceCallButton',
  'chatInputFormVoiceChatButton',
  'chatStopStreamingButton',
  'chatWorkingIndicator',
  'componentsGuidedSuggestedPrompts',
  'welcomeChatExploreMentors',
  'uiDialog',
] as const;

/**
 * The desktop Code pill only exists inside Tauri. Detected after mount (Tauri
 * injects its globals some time after load), polling briefly like the OS
 * composer did.
 */
function useInTauri(): boolean {
  const [inTauri, setInTauri] = useState(false);
  useEffect(() => {
    if (isTauriApp()) {
      setInTauri(true);
      return;
    }
    let tries = 0;
    const timer = setInterval(() => {
      if (isTauriApp()) {
        setInTauri(true);
        clearInterval(timer);
      } else if (++tries > 10) {
        clearInterval(timer);
      }
    }, 500);
    return () => clearInterval(timer);
  }, []);
  return inTauri;
}

/**
 * Chime for a Code permission card while the user is in another app.
 *
 * The SDK renders its own permission cards and does not chime, and the OS
 * card that does is not mounted in this chat, so the sound has to come from
 * here. Drop this once the SDK card carries the chime itself.
 */
function usePermissionChime(inTauri: boolean): void {
  useEffect(() => {
    if (!inTauri) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    void (async () => {
      try {
        const { listen } = await import('@tauri-apps/api/event');
        const unlisten = await listen('opencode:permission_request', () => {
          if (isAppInBackground()) playAttentionChime();
        });
        if (cancelled) unlisten();
        else stop = unlisten;
      } catch {
        /* a courtesy only: the card on screen is the prompt itself */
      }
    })();
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [inTauri]);
}

function toOrigin(value: string | null | undefined): string | null {
  try {
    const origin = value ? new URL(value).origin : '';
    return origin && origin !== 'null' ? origin : null;
  } catch {
    return null;
  }
}

/**
 * Who may talk to the chat over `postMessage`, and where its parent-bound
 * messages go. The only legitimate cross-origin peer is the page hosting us:
 * - iframed (the `agent-ai` web component / embed snippet): the frame parent —
 *   `location.ancestorOrigins[0]` where the browser has it (can't be spoofed
 *   and survives in-frame navigations), else the referrer of the iframe load;
 * - a `?chat-action=` voice/screen-share popup: the page that opened it
 *   (`window.opener`), i.e. the popup's referrer.
 * Anything else is same-origin only. Our own origin is always allowed.
 */
export function resolveChatMessageOrigins(chatAction: string | null): {
  allowedParentOrigins?: string[];
  postMessageTargetOrigin?: string;
} {
  if (typeof window === 'undefined') return {};
  const ownOrigin = window.location.origin;
  let parentOrigin: string | null = null;
  if (isInIframe()) {
    parentOrigin =
      toOrigin(window.location.ancestorOrigins?.[0]) ??
      toOrigin(document.referrer);
  } else if (chatAction && window.opener) {
    parentOrigin = toOrigin(document.referrer);
  }
  return {
    allowedParentOrigins: parentOrigin
      ? [parentOrigin, ownOrigin]
      : [ownOrigin],
    postMessageTargetOrigin: parentOrigin ?? ownOrigin,
  };
}

type Props = {
  mode?: 'advanced' | 'default';
  isPreviewMode: boolean;
  hasBorder?: boolean;
  isInCanvasView?: boolean;
  /** Set on the project chat route; a new chat then shows the project landing page. */
  projectId?: string;
};

/**
 * OS wiring for the SDK `Chat`. The chat UI and behaviour live in the SDK;
 * this wrapper only supplies identity, environment, the host-owned hooks
 * (paywall, 402 credits UX, Browse in the Chrome extension, service-worker
 * connectivity, the shared event bus) and the Tauri-only Code controls.
 */
export function SdkChat({
  mode = 'default',
  isPreviewMode,
  hasBorder,
  isInCanvasView,
  projectId,
}: Props) {
  const { mentorId: mentorIdParam, tenantKey } =
    useParams<TenantKeyMentorIdParams>();
  const {
    getMentorId,
    navigateToExplore,
    navigateToMentor,
    navigateToProject,
  } = useNavigate();
  const mentorId = getMentorId() ?? mentorIdParam;
  const clientToolsEnabled = useClientToolsEnabled();
  const username = useUsername();
  const dmToken = useDmToken();
  const { userTenants } = useUserTenants();
  const { visitingTenant } = useVisitingTenant();
  const userIsStudent = useUserIsStudent();
  const isPublicRoute = useAccessingPublicRoute();
  const embed = useEmbedMode();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { executeWithTrialCheck } = useShowFreeTrialDialog();
  const { handle402Error } = usePaywallAware402ErrorCheck();
  const { status: swStatus } = useServiceWorker();
  const inExtensionPanel = useInExtensionPanel();
  const recording = useSkillRecordingContext();

  // Code mode (Tauri only): the pill, the skill sync it reports on, and the
  // approval mode its controls and the permission cards change.
  const inTauri = useInTauri();
  const codeShown = useCodeShownHere(inTauri);
  usePermissionChime(inTauri);
  const sessionId = useAppSelector(selectSessionId);
  const { data: mentorSettings } = useMentorSettings();
  const skillSync = useOpencodeSkillSync({
    org: tenantKey,
    mentorUniqueId: mentorSettings?.mentorUniqueId,
  });
  const approvalMode = useApprovalMode();
  const approvalsOffered = useApprovalsOffered();
  const { chooseMode } = useApprovalModeChoice(inTauri);

  const messages = useMessages() as Record<string, unknown>;
  const labels = useMemo(
    () =>
      Object.fromEntries(
        CHAT_LABEL_NAMESPACES.filter((ns) => messages[ns]).map((ns) => [
          ns,
          messages[ns],
        ]),
      ) as ChatLabels,
    [messages],
  );

  const chatAction = searchParams.get('chat-action');
  const messageOrigins = useMemo(
    () => resolveChatMessageOrigins(chatAction),
    [chatAction],
  );

  const config: ChatConfig = {
    baseWsUrl: appConfig.baseWsUrl,
    supportEmail: appConfig.supportEmail,
    authUrl: appConfig.authUrl,
    dmUrl: appConfig.dmUrl,
    mainTenantKey: appConfig.mainTenantKey(),
    enableSupportPhone: appConfig.enableSupportPhone,
    defaultSupportPhoneNumber: appConfig.defaultSupportPhoneNumber,
    maximumCharacterSizeToCopy: appConfig.maximumCharacterSizeToCopy,
    appSyncBanner:
      appConfig.showAppBanner() === 'true'
        ? {
            badge: appConfig.appBannerBadge(),
            text: appConfig.appBannerText(),
            link: appConfig.appBannerLink(),
            linkText: appConfig.appBannerLinkText(),
          }
        : null,
    navigateToAdminBilling: () => {
      const params = new URLSearchParams(searchParams.toString());
      params.set('profileTab', 'billing');
      router.push(`${pathname}?${params.toString()}`);
    },
    // Replaced, not pushed, so Back does not reopen Profile.
    openConnectedApps: () => {
      const params = new URLSearchParams(searchParams.toString());
      params.set('profileTab', 'connectedApps');
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    navigateToExplore: () => navigateToExplore(),
    navigateToMentor: (uniqueId) => navigateToMentor(uniqueId),
    navigateToProject,
    onUpgradeRequired: (proceed, isAdminAction) =>
      executeWithTrialCheck(proceed, isAdminAction),
    on402Error: handle402Error,
    eventBus,
    browse: {
      inExtensionPanel,
      // Only the panel can watch a page, so the row is offered only where
      // there is a worker behind it.
      recording:
        inExtensionPanel && recording
          ? {
              isRecording: recording.isRecording,
              count: recording.count,
              start: recording.start,
              stop: recording.stop,
            }
          : undefined,
    },
    // While the agent is paywalled, a chat error is the paywall's refusal (a
    // message sent with no chat session, which the paywall kept from
    // starting), so its plans come back instead of a generic error.
    suppressChatErrorToast: () =>
      (getMonetizationAccessStatus() === 'denied' &&
        requestMonetizationPaywall()) ||
      wasRecent402(),
    onSwitchToAutomatic: inTauri
      ? () => chooseMode('auto', { quiet: true })
      : undefined,
    // The macOS desktop WebView ignores browser downloads; save natively there.
    saveFile,
    isOnline: swStatus.isOnline,
    // Canvas (group: canvas): the OS GFM + KaTeX pipeline, so the canvas
    // editor/export/preview render tables and math like the OS canvas did.
    markdownToHtml,
    htmlToMarkdown,
    // Welcome screen (restore-welcome): the OS reads ai-search for anonymous
    // visitors too, matching the explore page (e929083c).
    exploreMentorsPublicFallback: false,
    // Messages & composer (restore-core): the OS gates upgrades through
    // onUpgradeRequired with no dialog, shows Share/Download to logged-out
    // visitors, and keeps focus in the composer while a reply streams.
    freeTrialDialog: null,
    showMessageActionsWhenLoggedOut: true,
    streamingFocusManagement: false,
    // Cross-window messaging (security): the SDK never posts to '*'; only the
    // embedding page / chat-action opener may message the chat.
    ...messageOrigins,
  };

  return (
    <Chat
      mode={mode}
      isPreviewMode={isPreviewMode}
      hasBorder={hasBorder}
      isInCanvasView={isInCanvasView}
      projectId={projectId}
      config={config}
      redirectToAuthSpa={redirectToAuthSpa}
      redirectToAuthSpaJoinTenant={() => redirectToAuthSpaJoinTenant()}
      username={username}
      userTenants={userTenants}
      visitingTenant={visitingTenant ?? undefined}
      axdToken={dmToken}
      mentorId={mentorId}
      tenantKey={tenantKey}
      userIsStudent={userIsStudent}
      isPublicRoute={isPublicRoute}
      toolResultBaseUrl={appConfig.dmUrl()}
      clientToolsEnabled={clientToolsEnabled}
      embed={embed}
      labels={labels}
      showConversationStarters
      showExploreMentors
      // Not in the phone apps: their external opener loads a link inside a
      // sign-in sheet.
      showChannelLinks={appConfig.enableAgentChannels() && !isTauriPhone()}
      showAiAppLinks={!isTauriPhone()}
      slots={{
        composerExtraControls: codeShown ? (
          <CodingModeButton
            sessionId={sessionId}
            skillSync={skillSync}
            approvalsSlot={null}
          />
        ) : undefined,
        // Rendered here rather than portaled from the pill: the SDK renders
        // each slot once per composer and the canvas split mounts two, so one
        // shared target would put both pills' buttons in the same composer.
        // Passed only while a pill offers it, because the SDK's action row
        // spaces its buttons with a gap that even an empty slot would take.
        composerActionControls:
          codeShown && approvalsOffered ? (
            <CodeApprovalsButton
              mode={approvalMode}
              onChange={(mode) => void chooseMode(mode)}
            />
          ) : undefined,
      }}
    />
  );
}
