import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';

import { SettingsTab } from './settings-tab';
import { MENTOR_VISIBILITY, MODALS } from '@/lib/constants';

// ============================================================================
// MOCKS
// ============================================================================

const mockUseParams = vi.fn();
const mockRouterReplace = vi.fn();
const mockGetMentorId = vi.fn();
const mockCloseEditMentorModal = vi.fn();
const mockNavigateToMentor = vi.fn();
const mockUseUsername = vi.fn();
const mockEnableRBAC = vi.fn();
const mockExecuteWithTrialCheck = vi.fn();
const mockDispatch = vi.fn();
const mockRbacPermissions = { mentors: { '/x/': { read: true } } };
const mockUseUserTenants = vi.fn();
const mockHandleTenantSwitch = vi.fn();
const mockInvalidateTags = vi.fn((tags: string[]) => ({
  type: 'invalidate',
  tags,
}));

const mockAgentSettingsProvider = vi.fn();
const mockAgentSettingsTab = vi.fn();

vi.mock('next/navigation', () => ({
  useParams: () => mockUseParams(),
  useRouter: () => ({ replace: mockRouterReplace }),
}));

// next-intl: echo the key so label mappings are assertable. Namespaced calls
// all share this echo — that's enough to prove each SDK label slot is wired to
// the right OS translation key.
vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('@/hooks/user-navigate', () => ({
  useNavigate: () => ({
    getMentorId: mockGetMentorId,
    closeEditMentorModal: mockCloseEditMentorModal,
    navigateToMentor: mockNavigateToMentor,
  }),
}));

vi.mock('@/hooks/use-user', () => ({
  useUsername: () => mockUseUsername(),
  useUserTenants: () => mockUseUserTenants(),
}));

vi.mock('@iblai/iblai-js/web-utils', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@iblai/iblai-js/web-utils')>();
  return {
    ...actual,
    useShowFreeTrialDialog: () => ({
      executeWithTrialCheck: mockExecuteWithTrialCheck,
    }),
  };
});

vi.mock('@/lib/config', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/config')>();
  return {
    ...actual,
    config: {
      ...actual.config,
      enableRBAC: () => mockEnableRBAC(),
    },
  };
});

vi.mock('@/lib/hooks', () => ({
  useAppDispatch: () => mockDispatch,
  useAppSelector: (selector: unknown) => {
    void selector;
    return mockRbacPermissions;
  },
}));

vi.mock('@/lib/utils', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/utils')>();
  return {
    ...actual,
    handleTenantSwitch: (...args: unknown[]) => mockHandleTenantSwitch(...args),
  };
});

vi.mock('@iblai/iblai-js/data-layer', () => ({
  chatPrivacyApiSlice: {
    util: {
      invalidateTags: (tags: string[]) => mockInvalidateTags(tags),
    },
  },
}));

vi.mock('@iblai/iblai-js/web-containers/next', () => ({
  AgentSettingsProvider: ({
    children,
    ...value
  }: {
    children: React.ReactNode;
  }) => {
    mockAgentSettingsProvider(value);
    return <div data-testid="agent-settings-provider">{children}</div>;
  },
  AgentSettingsTab: (props: unknown) => {
    mockAgentSettingsTab(props);
    return <div data-testid="agent-settings-tab">AgentSettingsTab</div>;
  },
}));

// ============================================================================
// HELPERS
// ============================================================================

const providerValue = () =>
  mockAgentSettingsProvider.mock.calls.at(-1)![0] as Record<string, unknown>;
const tabProps = () =>
  mockAgentSettingsTab.mock.calls.at(-1)![0] as Record<string, any>;

// ============================================================================
// TESTS
// ============================================================================

describe('SettingsTab', () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();

    mockUseParams.mockReturnValue({
      tenantKey: 'acme',
      mentorId: 'mentor-1',
    });
    mockGetMentorId.mockReturnValue(null);
    mockUseUsername.mockReturnValue('jane');
    mockEnableRBAC.mockReturnValue(false);
    mockUseUserTenants.mockReturnValue({
      userTenants: [
        { key: 'acme', name: 'Acme', is_admin: true },
        { key: 'beta', name: null, is_admin: false },
      ],
    });
  });

  afterEach(() => cleanup());

  describe('Provider wiring', () => {
    it('wraps AgentSettingsTab in an AgentSettingsProvider with the resolved identity + config', () => {
      render(<SettingsTab />);

      expect(screen.getByTestId('agent-settings-provider')).toBeInTheDocument();
      expect(screen.getByTestId('agent-settings-tab')).toBeInTheDocument();

      const value = providerValue();
      expect(value.tenantKey).toBe('acme');
      expect(value.mentorId).toBe('mentor-1');
      expect(value.username).toBe('jane');
      expect(value.enableRBAC).toBe(false);
      expect(value.rbacPermissions).toBe(mockRbacPermissions);
      // Same values, labels from next-intl (the prompts-tab visibility
      // selects read them).
      expect(value.visibilityOptions).toEqual(
        MENTOR_VISIBILITY.map((option) => ({
          ...option,
          label: {
            viewable_by_tenant_admins: 'administratorsOption',
            viewable_by_tenant_students: 'usersOption',
            viewable_by_anyone: 'anyoneOption',
          }[option.value],
        })),
      );
    });

    it('keeps the constant label for a visibility option without a translation', () => {
      const extra = { label: 'Department', value: 'viewable_by_department' };
      (MENTOR_VISIBILITY as { label: string; value: string }[]).push(extra);
      try {
        render(<SettingsTab />);
        expect(providerValue().visibilityOptions).toContainEqual(extra);
      } finally {
        MENTOR_VISIBILITY.pop();
      }
    });

    it('forwards the config-derived enableRBAC flag', () => {
      mockEnableRBAC.mockReturnValue(true);
      render(<SettingsTab />);
      expect(providerValue().enableRBAC).toBe(true);
    });

    it('routes executeGatedAction through the OS paywall check', () => {
      render(<SettingsTab />);
      const fn = vi.fn();
      (providerValue().executeGatedAction as (f: () => unknown) => unknown)(fn);
      expect(mockExecuteWithTrialCheck).toHaveBeenCalledWith(fn);
    });
  });

  describe('Active mentor id resolution', () => {
    it('prefers getMentorId() when provided', () => {
      mockGetMentorId.mockReturnValue('nav-mentor');
      render(<SettingsTab />);
      expect(providerValue().mentorId).toBe('nav-mentor');
    });

    it('falls back to params.mentorId when getMentorId() is null', () => {
      mockGetMentorId.mockReturnValue(null);
      render(<SettingsTab />);
      expect(providerValue().mentorId).toBe('mentor-1');
    });
  });

  describe('Guard clauses', () => {
    it('renders nothing when tenantKey is missing', () => {
      mockUseParams.mockReturnValue({ tenantKey: undefined, mentorId: 'm' });
      const { container } = render(<SettingsTab />);
      expect(container.firstChild).toBeNull();
      expect(mockAgentSettingsProvider).not.toHaveBeenCalled();
    });

    it('renders nothing when both mentorId and getMentorId() are missing', () => {
      mockUseParams.mockReturnValue({ tenantKey: 'acme', mentorId: undefined });
      mockGetMentorId.mockReturnValue(null);
      const { container } = render(<SettingsTab />);
      expect(container.firstChild).toBeNull();
      expect(mockAgentSettingsProvider).not.toHaveBeenCalled();
    });

    it('renders nothing when username is missing', () => {
      mockUseUsername.mockReturnValue(undefined);
      const { container } = render(<SettingsTab />);
      expect(container.firstChild).toBeNull();
      expect(mockAgentSettingsProvider).not.toHaveBeenCalled();
    });
  });

  describe('Tenant list', () => {
    it('maps the tenants query to the CopyMentorTenant shape', () => {
      render(<SettingsTab />);
      expect(tabProps().tenants).toEqual([
        { key: 'acme', name: 'Acme', is_admin: true },
        { key: 'beta', name: null, is_admin: false },
      ]);
    });

    // Read from storage, so there is no in-flight state to report — and no
    // request to the edX LMS on every open of this tab.
    it('defaults to an empty tenant list when nothing is cached', () => {
      mockUseUserTenants.mockReturnValue({ userTenants: [] });
      render(<SettingsTab />);
      expect(tabProps().tenants).toEqual([]);
    });

    it('reports no loading state, since the list is already in hand', () => {
      render(<SettingsTab />);
      expect(tabProps().isLoadingTenants).toBeUndefined();
    });
  });

  describe('Labels override (agent -> mentor/OS wording)', () => {
    it('maps every label to its next-intl key', () => {
      render(<SettingsTab />);
      const labels = tabProps().labels;

      expect(labels.header.title).toBe('settingsHeading');
      expect(labels.actions.save).toBe('saveButton');
      expect(labels.toasts.saveSuccess).toBe('agentUpdatedSuccess');
      expect(labels.deleteModal.title).toBe('title');
      expect(labels.copyModal.title).toBe('dialogTitle');
      expect(labels.copyModal.defaultNamePrefix).toBe('defaultCopyNamePrefix');

      expect(labels.fields.whoCanView.options).toEqual({
        administrators: 'administratorsOption',
        students: 'usersOption',
        anyone: 'anyoneOption',
      });
      expect(labels.fields.whoCanView.adminOnlyNote).toBe(
        'whoCanViewAdminOnlyNote',
      );
      expect(labels.adminVisibilityConfirm).toEqual({
        title: 'title',
        description: 'description',
        cancel: 'cancel',
        confirm: 'confirm',
      });
      expect(labels.fields.showReasoning).toEqual({
        label: 'enableVerboseReasoningLabel',
        tooltip: 'enableVerboseReasoningTooltip',
      });

      // Sub-tabs, section headings, and the full Capabilities toggle set are
      // all wired to their OS i18n keys.
      expect(labels.subTabs).toEqual({
        basic: 'tabBasic',
        discovery: 'tabDiscovery',
        capabilities: 'tabCapabilities',
        welcomeScreen: 'tabWelcomeScreen',
      });
      expect(labels.sections).toEqual({
        chatExperience: 'chatExperienceHeading',
        advanced: 'advancedHeading',
        globalSettings: 'globalSettingsHeading',
        contextLimits: 'contextLimitsHeading',
      });
      // #2476: File Attachments has a switch per surface, so the wrapper must
      // supply the two column headings and the embed-column label alongside
      // the in-app one.
      expect(labels.surfaces).toEqual({
        inAppChat: 'inAppChatSurfaceLabel',
        embedWidget: 'embedWidgetSurfaceLabel',
      });
      // The Global Capabilities note and the per-column tooltips are
      // host-supplied.
      expect(labels.notes).toEqual({
        globalSettings: 'globalSettingsNote',
        inAppChat: 'inAppChatNote',
        embedWidget: 'embedWidgetNote',
      });
      expect(labels.fields.showAttachment).toEqual({
        label: 'enableFileAttachmentsLabel',
        tooltip: 'enableFileAttachmentsTooltip',
      });
      expect(labels.fields.embedShowAttachment.label).toBe(
        'embedShowAttachmentLabel',
      );
      expect(labels.fields).not.toHaveProperty('showVoiceCall');
      expect(labels.fields).not.toHaveProperty('showVoiceRecord');
      expect(labels.fields).not.toHaveProperty('embedShowVoiceCall');
      expect(labels.fields).not.toHaveProperty('embedShowVoiceRecord');
      expect(labels.fields).not.toHaveProperty('inChatModelChange');
      expect(labels.fields).not.toHaveProperty('enhancedDocRetrieval');
      expect(labels.fields).not.toHaveProperty('smartDocRetrieval');
      expect(labels.fields.showLastConversation).toEqual({
        label: 'showLastConversationLabel',
        tooltip: 'showLastConversationTooltip',
      });
      expect(labels.fields.promptCaching.label).toBe(
        'enablePromptCachingLabel',
      );
      // The field keeps its `clientTools` name; only the copy became Cowork.
      expect(labels.fields.clientTools).toEqual({
        label: 'enableCoworkLabel',
        tooltip: 'enableCoworkTooltip',
      });
      expect(labels.fields.chatHistoryMessages).toEqual({
        label: 'chatHistoryMessagesLabel',
        tooltip: 'chatHistoryMessagesTooltip',
        placeholder: 'chatHistoryMessagesPlaceholder',
        minValueError: 'contextLimitMinValueError',
      });
      expect(labels.fields.chatHistoryTokens.label).toBe(
        'chatHistoryTokensLabel',
      );
      expect(labels.fields.documentChunks.label).toBe('documentChunksLabel');
    });

    it('passes every Allowed File Types label from its next-intl key', async () => {
      render(<SettingsTab />);
      const en = (await import('../../../messages/en.json')).default
        .tabsSettingsTab.allowedFileTypes;
      expect(tabProps().labels.allowedFileTypes).toEqual(
        Object.fromEntries(Object.keys(en).map((key) => [key, key])),
      );
    });

    it('passes every Discovery label from its next-intl key', async () => {
      render(<SettingsTab />);
      const en = (await import('../../../messages/en.json')).default
        .tabsSettingsTab.discoveryAccess;
      expect(tabProps().labels.discoveryAccess).toEqual(
        Object.fromEntries(Object.keys(en).map((key) => [key, key])),
      );
    });
  });

  // The SDK builds the copy's default name as `${prefix} ${sourceName}` — it
  // owns the separator. A prefix that carries its own trailing space (as an
  // ICU "Copy of {name}" rendered with an empty name did) produces
  // "Copy of  Agent" on the copied agent, so keep every catalog value bare.
  describe('Settings tab catalogs', () => {
    it('translates the visibility options and verbose reasoning in every locale', async () => {
      const catalogs = {
        en: (await import('../../../messages/en.json')).default,
        es: (await import('../../../messages/es.json')).default,
        fr: (await import('../../../messages/fr.json')).default,
        zh: (await import('../../../messages/zh.json')).default,
      };
      const keys = [
        'administratorsOption',
        'usersOption',
        'anyoneOption',
        'enableVerboseReasoningLabel',
        'enableVerboseReasoningTooltip',
      ];

      for (const [locale, messages] of Object.entries(catalogs)) {
        const tab = (
          messages as unknown as { tabsSettingsTab: Record<string, string> }
        ).tabsSettingsTab;
        for (const key of keys) {
          expect(tab[key], `${locale}.${key}`).toBeTruthy();
        }
      }
      expect(catalogs.en.tabsSettingsTab.enableVerboseReasoningLabel).toBe(
        'Enable Verbose Reasoning',
      );
    });

    it('translates the Context Limits copy in every locale', async () => {
      const keys = [
        'contextLimitsHeading',
        'contextLimitMinValueError',
        ...[
          'chatHistoryMessages',
          'chatHistoryTokens',
          'documentChunks',
        ].flatMap((field) => [
          `${field}Label`,
          `${field}Tooltip`,
          `${field}Placeholder`,
        ]),
      ];

      for (const locale of ['en', 'es', 'fr', 'zh']) {
        const messages = (await import(`../../../messages/${locale}.json`))
          .default as { tabsSettingsTab: Record<string, string> };
        for (const key of keys) {
          expect(
            messages.tabsSettingsTab[key],
            `${locale}.${key}`,
          ).toBeTruthy();
        }
      }
    });
  });

  describe('Allowed File Types catalogs', () => {
    it('has every label in every locale, with the SDK placeholders kept', async () => {
      const en = (await import('../../../messages/en.json')).default
        .tabsSettingsTab.allowedFileTypes as Record<string, string>;

      for (const locale of ['en', 'es', 'fr', 'zh']) {
        const messages = (await import(`../../../messages/${locale}.json`))
          .default as {
          tabsSettingsTab: { allowedFileTypes: Record<string, string> };
        };
        const copy = messages.tabsSettingsTab.allowedFileTypes;
        for (const key of Object.keys(en)) {
          expect(copy[key], `${locale}.${key}`).toBeTruthy();
        }
        expect(copy.countMany, locale).toContain('{count}');
        for (const key of [
          'removeAriaLabel',
          'duplicateError',
          'unsupportedTooltip',
          'savedUnsupportedTooltip',
        ]) {
          expect(copy[key], `${locale}.${key}`).toContain('{ext}');
        }
        expect(copy.savedUnsupportedNote, locale).toContain('{types}');
      }
    });
  });

  describe('Discovery catalogs', () => {
    it('has every label in every locale and never names the tenant', async () => {
      const en = (await import('../../../messages/en.json')).default
        .tabsSettingsTab.discoveryAccess as Record<string, string>;
      expect(en.audienceLabel).toBe('Who Can Use This Agent?');
      expect(en.publicCatalogLabel).toBe('List in Public Catalog');
      expect(en.guestChatLabel).toBe('Allow Chat Without Signing In');

      for (const locale of ['en', 'es', 'fr', 'zh']) {
        const messages = (await import(`../../../messages/${locale}.json`))
          .default as {
          tabsSettingsTab: { discoveryAccess: Record<string, string> };
        };
        const copy = messages.tabsSettingsTab.discoveryAccess;
        expect(Object.keys(copy).sort(), locale).toEqual(
          Object.keys(en).sort(),
        );
        for (const key of Object.keys(en)) {
          expect(copy[key], `${locale}.${key}`).toBeTruthy();
          expect(copy[key], `${locale}.${key}`).not.toMatch(/\{|tenant/i);
        }
      }
    });
  });

  describe('Copy-name prefix catalogs', () => {
    it('stores a bare prefix with no separator or placeholder', async () => {
      const catalogs = {
        en: (await import('../../../messages/en.json')).default,
        es: (await import('../../../messages/es.json')).default,
        fr: (await import('../../../messages/fr.json')).default,
        zh: (await import('../../../messages/zh.json')).default,
      };

      for (const [locale, messages] of Object.entries(catalogs)) {
        const prefix = (
          messages as unknown as {
            settingsTabCopyMentorModal: { defaultCopyNamePrefix: string };
          }
        ).settingsTabCopyMentorModal.defaultCopyNamePrefix;

        expect(prefix, locale).toBeTruthy();
        expect(prefix, locale).toBe(prefix.trim());
        expect(prefix, locale).not.toContain('{name}');
      }
    });
  });

  describe('onSuccessfulSave', () => {
    it('invalidates the chat-privacy cache tag', () => {
      render(<SettingsTab />);
      tabProps().onSuccessfulSave({});
      expect(mockInvalidateTags).toHaveBeenCalledWith(['ChatPrivacyEffective']);
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'invalidate',
        tags: ['ChatPrivacyEffective'],
      });
    });
  });

  describe('onSuccessfulDelete', () => {
    it('closes the modal and returns to Explore when the page mentor is deleted', () => {
      render(<SettingsTab />);
      tabProps().onSuccessfulDelete('mentor-1');
      expect(mockCloseEditMentorModal).toHaveBeenCalled();
      expect(mockRouterReplace).toHaveBeenCalledWith('/platform/acme/explore');
    });

    it('closes the modal but stays put when a different mentor is deleted', () => {
      mockGetMentorId.mockReturnValue('nav-mentor');
      render(<SettingsTab />);
      tabProps().onSuccessfulDelete('nav-mentor');
      expect(mockCloseEditMentorModal).toHaveBeenCalled();
      expect(mockRouterReplace).not.toHaveBeenCalled();
    });
  });

  describe('onSuccessfulCopy', () => {
    it('navigates to the new agent with its settings open', () => {
      render(<SettingsTab />);
      tabProps().onSuccessfulCopy({ forkedMentorId: 'fork-1' });
      const expectedStack = JSON.stringify([
        {
          name: MODALS.EDIT_MENTOR.name,
          tab: MODALS.EDIT_MENTOR.tabs.settings,
        },
      ]);
      expect(mockNavigateToMentor).toHaveBeenCalledWith(
        'fork-1',
        `modal=${expectedStack}`,
      );
    });

    // Only same-organization copies report back. A copy into any other one is
    // made by the auth app, which lands the user on the result itself — so
    // this app never switches organizations on a copy's behalf.
    it('never switches organizations itself', () => {
      render(<SettingsTab />);
      tabProps().onSuccessfulCopy({ forkedMentorId: 'fork-1' });
      expect(mockHandleTenantSwitch).not.toHaveBeenCalled();
    });

    it('hands the auth app URL to the settings tab for copies made elsewhere', () => {
      render(<SettingsTab />);
      expect(tabProps().authUrl).toBeTruthy();
    });
  });
});
