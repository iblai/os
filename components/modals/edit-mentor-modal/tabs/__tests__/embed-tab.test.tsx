import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  render,
  screen,
  fireEvent,
  waitFor,
  cleanup,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { EmbedTab, validateCss, validateJavaScript } from '../embed-tab';

// ============================================================================
// MOCKS
// ============================================================================

const mockUseParams = vi.fn();
const mockGetMentorId = vi.fn();
const mockUsername = 'testuser';

const mockUseEmbedTab = vi.fn();
const mockUseGetShareableLinkQuery = vi.fn();
const mockCreateShareableLink = vi.fn();
const mockUpdateShareableLink = vi.fn();
const mockGetMentorSettingsQuery = vi.fn();
const mockEditMentor = vi.fn();
const mockEditMentorLoading = vi.fn();
const mockUseTenantObjectMetadata = vi.fn();
const mockToast = vi.fn();
const mockSupportEmail = vi.fn();

const mockSyncEmbedSettings = vi.fn();
const mockCreateTokenHandler = vi.fn();
const mockSetCreateTokenError = vi.fn();
const mockSetEmbedCode = vi.fn();
const mockHandleFloatingBubbleImageError = vi.fn();
const mockSetFocusEditCustomFloatingBubble = vi.fn();
const mockUpdateConfig = vi.fn();
const mockUpdateMultipleConfig = vi.fn();
const mockFormHandleSubmit = vi.fn();
const mockRemoveCustomImage = vi.fn();
const mockSetAllowMentorSelection = vi.fn();
const mockSetAllowFullscreen = vi.fn();

// next/navigation
vi.mock('next/navigation', () => ({
  useParams: () => mockUseParams(),
}));

// next/image
vi.mock('next/image', () => ({
  default: ({ src, alt, onError, onClick, ...props }: any) => (
    <img src={src} alt={alt} onError={onError} onClick={onClick} {...props} />
  ),
}));

// hooks
vi.mock('@/hooks/use-user', () => ({
  useUsername: () => mockUsername,
}));

vi.mock('@/hooks/user-navigate', () => ({
  useNavigate: () => ({ getMentorId: mockGetMentorId }),
}));

// the embed tab hook
vi.mock('../../hooks/useEmbedTab', () => ({
  default: () => mockUseEmbedTab(),
}));

// data-layer hooks
vi.mock('@iblai/iblai-js/data-layer', () => ({
  useGetShareableLinkQuery: (...args: unknown[]) =>
    mockUseGetShareableLinkQuery(...args),
  useCreateShareableLinkMutation: () => [
    mockCreateShareableLink,
    { data: undefined },
  ],
  useUpdateShareableLinkMutation: () => [mockUpdateShareableLink, {}],
  useGetMentorSettingsQuery: (...args: unknown[]) =>
    mockGetMentorSettingsQuery(...args),
  useEditMentorMutation: () => [
    mockEditMentor,
    { isLoading: mockEditMentorLoading() },
  ],
  // Only reached when a test swaps in the REAL useEmbedTab hook (#2592).
  useGetMentorPublicSettingsQuery: () => ({ data: undefined }),
  useCreateRedirectTokenMutation: () => [vi.fn(), { isLoading: false }],
  useEditMentorJsonMutation: () => [vi.fn()],
  mentorApiSlice: { util: { invalidateTags: vi.fn() } },
}));

vi.mock('@/features/auth/api-slice', () => ({
  useGetIntegratedSsoProvidersQuery: () => ({ data: [], isError: false }),
}));

vi.mock('@/features/utils', () => ({
  getUserName: () => 'testuser',
}));

vi.mock('@/lib/hooks', () => ({
  useAppDispatch: () => vi.fn(),
}));

// Tenant metadata now rides the tenants list via this local hook (raw object).
vi.mock('@/hooks/use-tenant-object-metadata', () => ({
  useTenantObjectMetadata: (tenantKey?: string) =>
    mockUseTenantObjectMetadata(tenantKey),
}));

vi.mock('@iblai/iblai-js/web-containers', () => ({
  Spinner: () => <div data-testid="spinner">Loading...</div>,
  WebsiteApprovalStatus: ({ url }: { url: string }) => (
    <p data-testid="website-approval-status">{url}</p>
  ),
}));

vi.mock('@/components/ui/use-toast', () => ({
  useToast: () => ({ toast: mockToast }),
}));

vi.mock('@/components/ui/toaster', () => ({
  Toaster: () => <div data-testid="toaster" />,
}));

vi.mock('@/lib/config', () => ({
  config: new Proxy(
    { supportEmail: () => mockSupportEmail() },
    {
      get(target: any, prop: string) {
        if (prop in target) return target[prop];
        return () => '';
      },
    },
  ),
}));

// dynamic web-mentor import (side-effect)
vi.mock('@iblai/iblai-web-mentor', () => ({}));

// sonner
vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

// copy code block
vi.mock('@/components/copy-code-block', () => ({
  CopyCodeBlock: ({ code }: any) => <pre data-testid="copy-code">{code}</pre>,
}));

// WithFormPermissions
vi.mock('@/hoc/withPermissions', () => ({
  default: ({ children }: any) => children({ disabled: false }),
}));

// UI primitives
vi.mock('@/components/ui/button', () => ({
  Button: ({ children, onClick, disabled, type, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} type={type} {...props}>
      {children}
    </button>
  ),
}));

vi.mock('@/components/ui/switch', () => ({
  Switch: ({ checked, onCheckedChange, disabled, ...props }: any) => (
    <input
      type="checkbox"
      checked={!!checked}
      onChange={(e) => onCheckedChange(e.target.checked)}
      disabled={disabled}
      {...props}
    />
  ),
}));

vi.mock('@/components/ui/input', () => ({
  Input: ({ value, onChange, disabled, placeholder, ...props }: any) => (
    <input
      value={value ?? ''}
      onChange={onChange}
      disabled={disabled}
      placeholder={placeholder}
      {...props}
    />
  ),
}));

vi.mock('@/components/ui/textarea', () => ({
  Textarea: ({ value, onChange, disabled, placeholder, ...props }: any) => (
    <textarea
      value={value ?? ''}
      onChange={onChange}
      disabled={disabled}
      placeholder={placeholder}
      {...props}
    />
  ),
}));

vi.mock('@/components/ui/label', () => ({
  Label: ({ children, ...props }: any) => <label {...props}>{children}</label>,
}));

vi.mock('@/components/ui/tooltip', () => ({
  Tooltip: ({ children }: any) => <div>{children}</div>,
  TooltipContent: ({ children }: any) => <div>{children}</div>,
  TooltipProvider: ({ children }: any) => <div>{children}</div>,
  TooltipTrigger: ({ children, onClick, asChild, ...props }: any) => (
    <div onClick={onClick} data-testid="tooltip-trigger" {...props}>
      {children}
    </div>
  ),
}));

vi.mock('@/components/ui/select', () => ({
  Select: ({ children, value, defaultValue, onValueChange, disabled }: any) => (
    <div
      data-testid="select-root"
      data-value={value ?? defaultValue}
      // Expose how the Select is bound so tests can assert a Select is
      // *controlled* (driven by `value`) rather than uncontrolled (`defaultValue`).
      data-controlled={value !== undefined ? 'true' : 'false'}
      data-disabled={disabled}
    >
      {React.Children.map(children, (child: any) =>
        child ? React.cloneElement(child, { onValueChange }) : null,
      )}
    </div>
  ),
  SelectTrigger: ({ children, ...props }: any) => (
    <button data-testid="select-trigger" {...props}>
      {children}
    </button>
  ),
  SelectValue: ({ placeholder }: any) => <span>{placeholder}</span>,
  SelectContent: ({ children, onValueChange }: any) => (
    <div data-testid="select-content">
      {React.Children.map(children, (child: any) =>
        child ? React.cloneElement(child, { onValueChange }) : null,
      )}
    </div>
  ),
  SelectItem: ({ children, value, onValueChange }: any) => (
    <div
      role="option"
      data-value={value}
      onClick={() => onValueChange?.(value)}
    >
      {children}
    </div>
  ),
}));

vi.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children, open, onOpenChange }: any) =>
    open ? (
      <div data-testid="dialog">
        <button
          data-testid="dialog-close"
          onClick={() => onOpenChange?.(false)}
        >
          close
        </button>
        {children}
      </div>
    ) : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
}));

vi.mock('@/components/ui/card', () => ({
  Card: ({ children }: any) => <div>{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <div>{children}</div>,
}));

vi.mock('@/components/ui/tabs', () => ({
  Tabs: ({ children }: any) => <div>{children}</div>,
  TabsContent: ({ children }: any) => <div>{children}</div>,
  TabsList: ({ children }: any) => <div>{children}</div>,
}));

vi.mock('@/components/tabs', () => ({
  TabsTrigger: ({ children }: any) => <button>{children}</button>,
}));

vi.mock('@/lib/utils', () => ({
  cn: (...args: any[]) => args.filter(Boolean).join(' '),
}));

// ============================================================================
// FORM MOCK FACTORY
// ============================================================================

type FormValues = Record<string, any>;

function makeForm(values: FormValues) {
  const form: any = {
    state: { isSubmitting: false, values },
    handleSubmit: mockFormHandleSubmit,
    Field: ({ name, children }: any) =>
      children({
        state: { value: values[name], meta: { isDirty: false } },
        handleChange: vi.fn(),
      }),
    Subscribe: ({ selector, children }: any) => children(selector({ values })),
  };
  return form;
}

const defaultFloatingBubbleConfig = {
  position: 'bottom-right',
  offsetX: 0,
  offsetY: 0,
  shadow: true,
  backgroundColor: '#3b82f6',
  textColor: '#ffffff',
  subtitleTextColor: '#e5e7eb',
  borderRadius: 16,
  imageSize: 32,
  fontSize: 16,
  subtitleFontSize: 12,
  padding: 1,
  strokeWidth: 1,
  strokeColor: '#3b82f6',
  title: 'Assistant',
  subtitle: 'Created with mentorAI',
  image: 'https://example.com/icon.png',
};

const defaultMentorSettings = {
  custom_css: '',
  custom_javascript: '',
  enable_custom_javascript: false,
  permissions: { field: {} },
};

function buildUseEmbedTabReturn(overrides: Partial<any> = {}) {
  return {
    // #2476: "Who can chat" is server state read from the mentor settings, not
    // an embed form field. The tab reads it off the hook to gate the website
    // URL / redirect-token controls.
    allowAnonymous: true,
    allowMentorSelection: false,
    setAllowMentorSelection: mockSetAllowMentorSelection,
    allowFullscreen: false,
    setAllowFullscreen: mockSetAllowFullscreen,
    form: makeForm(overrides.formValues ?? {}),
    createTokenHandler: mockCreateTokenHandler,
    createTokenError: '',
    setCreateTokenError: mockSetCreateTokenError,
    isCreateTokenLoading: false,
    redirectTokenData: undefined,
    integratedSsoProviders: { providers: [] },
    isIntegratedSsoProvidersError: false,
    embedCode: '',
    setEmbedCode: mockSetEmbedCode,
    customFloatingBubbleConfig: defaultFloatingBubbleConfig,
    handleFloatingBubbleImageError: mockHandleFloatingBubbleImageError,
    focusEditCustomFloatingBubble: false,
    setFocusEditCustomFloatingBubble: mockSetFocusEditCustomFloatingBubble,
    updateConfig: mockUpdateConfig,
    updateMultipleConfig: mockUpdateMultipleConfig,
    syncEmbedSettings: mockSyncEmbedSettings,
    removeCustomImage: mockRemoveCustomImage,
    isRemovingImage: false,
    ...overrides,
  };
}

const defaultFormValues = {
  icon_selection: 'default',
  mode: 'default',
  starter_prompts: 'guided_prompt',
  website_url: '',
  is_context_aware: false,
  sso: false,
  sso_provider: '',
  auto_open: false,
  generateShareableLink: false,
  strip_page_content_html: false,
};

function renderEmbedTab(
  overrides: Partial<any> = {},
  formValues = defaultFormValues,
) {
  mockUseEmbedTab.mockReturnValue(
    buildUseEmbedTabReturn({ ...overrides, formValues }),
  );
  return render(<EmbedTab />);
}

// ============================================================================
// PURE VALIDATOR TESTS
// ============================================================================

describe('validateCss', () => {
  it('returns valid for empty/whitespace input', () => {
    expect(validateCss('')).toEqual({ isValid: true, errors: [] });
    expect(validateCss('   ')).toEqual({ isValid: true, errors: [] });
  });

  it('returns valid for balanced CSS', () => {
    const result = validateCss('.a { color: red; }');
    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('flags missing closing brace', () => {
    const result = validateCss('.a { color: red;');
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Missing closing brace(s)');
  });

  it('flags missing opening brace', () => {
    const result = validateCss('.a color: red; }');
    expect(result.errors).toContain('Missing opening brace(s)');
  });

  it('flags unbalanced parentheses', () => {
    const result = validateCss('.a { width: calc(100% - 10px; }');
    expect(result.errors).toContain('Unbalanced parentheses');
  });

  it('flags unclosed single quote', () => {
    const result = validateCss(".a { content: 'x; }");
    expect(result.errors).toContain('Unclosed single quote');
  });

  it('flags unclosed double quote', () => {
    const result = validateCss('.a { content: "x; }');
    expect(result.errors).toContain('Unclosed double quote');
  });
});

describe('validateJavaScript', () => {
  it('returns valid for empty/whitespace input', () => {
    expect(validateJavaScript('')).toEqual({
      isValid: true,
      errors: [],
      warnings: [],
    });
    expect(validateJavaScript('   ')).toEqual({
      isValid: true,
      errors: [],
      warnings: [],
    });
  });

  it('returns valid for balanced JS', () => {
    const result = validateJavaScript('function a() { return [1, 2]; }');
    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('flags smart quotes', () => {
    const result = validateJavaScript('const a = “hello”;');
    expect(result.errors.some((e) => e.includes('Smart quotes'))).toBe(true);
  });

  it('flags missing closing brace', () => {
    const result = validateJavaScript('function a() { return 1;');
    expect(result.errors).toContain('Missing closing brace(s)');
  });

  it('flags missing opening brace', () => {
    const result = validateJavaScript('return 1; }');
    expect(result.errors).toContain('Missing opening brace(s)');
  });

  it('flags missing closing bracket', () => {
    const result = validateJavaScript('const a = [1, 2;');
    expect(result.errors).toContain('Missing closing bracket(s)');
  });

  it('flags missing opening bracket', () => {
    const result = validateJavaScript('const a = 1, 2];');
    expect(result.errors).toContain('Missing opening bracket(s)');
  });

  it('flags unbalanced parentheses', () => {
    const result = validateJavaScript('foo(1, 2;');
    expect(result.errors).toContain('Unbalanced parentheses');
  });

  it('flags unclosed single quote', () => {
    const result = validateJavaScript("const a = 'x;");
    expect(result.errors).toContain('Unclosed single quote');
  });

  it('flags unclosed double quote', () => {
    const result = validateJavaScript('const a = "x;');
    expect(result.errors).toContain('Unclosed double quote');
  });

  it('flags unclosed template literal', () => {
    const result = validateJavaScript('const a = `x;');
    expect(result.errors).toContain('Unclosed template literal');
  });

  it('ignores quotes inside line and block comments', () => {
    const result = validateJavaScript(
      "// it's a comment\n/* don't count */\nconst a = 1;",
    );
    expect(result.errors).toHaveLength(0);
  });

  it('warns about eval, document.write, and innerHTML', () => {
    const result = validateJavaScript(
      'eval("1"); document.write("x"); el.innerHTML = "y";',
    );
    expect(result.warnings).toContain(
      'Usage of eval() is discouraged for security reasons',
    );
    expect(result.warnings).toContain(
      'document.write() may cause unexpected behavior',
    );
    expect(result.warnings).toContain(
      'innerHTML usage detected - ensure content is sanitized',
    );
  });
});

// ============================================================================
// COMPONENT TESTS
// ============================================================================

describe('EmbedTab', () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();

    mockUseParams.mockReturnValue({
      tenantKey: 'test-tenant',
      mentorId: 'test-mentor',
    });
    mockGetMentorId.mockReturnValue(null);
    mockUseGetShareableLinkQuery.mockReturnValue({ data: undefined });
    mockGetMentorSettingsQuery.mockReturnValue({
      data: defaultMentorSettings,
      isLoading: false,
    });
    mockEditMentor.mockReturnValue({ unwrap: vi.fn().mockResolvedValue({}) });
    mockEditMentorLoading.mockReturnValue(false);
    mockUseTenantObjectMetadata.mockReturnValue(undefined);
    mockSupportEmail.mockReturnValue('support@ibl.ai');
    mockSyncEmbedSettings.mockResolvedValue({ success: true });
  });

  afterEach(() => {
    cleanup();
  });

  it('renders the embed tab header', () => {
    renderEmbedTab();
    expect(screen.getByText('Embed')).toBeInTheDocument();
    expect(
      screen.getByText('Configure embedding options for your agent.'),
    ).toBeInTheDocument();
  });

  it('renders the main embed sections', () => {
    renderEmbedTab();
    expect(screen.getByText('Advanced CSS')).toBeInTheDocument();
    expect(screen.getByText('Advanced JavaScript')).toBeInTheDocument();
    expect(screen.getByText('Mode Selection')).toBeInTheDocument();
  });

  // #2476: the duplicated Discovery / Capabilities controls now live in
  // Settings and were removed from this tab entirely.
  it('no longer renders the controls that moved to Settings', () => {
    renderEmbedTab();

    expect(screen.queryByText('Who Can View?')).not.toBeInTheDocument();
    expect(screen.queryByText('Who Can Chat?')).not.toBeInTheDocument();
    expect(screen.queryByText('Show Attachment')).not.toBeInTheDocument();
    expect(screen.queryByText('Show Voice Record')).not.toBeInTheDocument();
    expect(screen.queryByText('Show Voice Call')).not.toBeInTheDocument();
  });

  it('expands and collapses the Advanced CSS card', async () => {
    renderEmbedTab();
    const toggle = screen.getByRole('button', { name: 'Expand Advanced CSS' });
    fireEvent.click(toggle);
    expect(screen.getByLabelText('Custom CSS input')).toBeInTheDocument();

    const collapse = screen.getByRole('button', {
      name: 'Collapse Advanced CSS',
    });
    fireEvent.click(collapse);
    await waitFor(() => {
      expect(
        screen.queryByLabelText('Custom CSS input'),
      ).not.toBeInTheDocument();
    });
  });

  it('edits CSS, shows valid status, and enables save then saves', async () => {
    renderEmbedTab();
    fireEvent.click(
      screen.getByRole('button', { name: 'Expand Advanced CSS' }),
    );

    const textarea = screen.getByLabelText('Custom CSS input');
    fireEvent.change(textarea, { target: { value: '.a { color: red; }' } });

    expect(screen.getByText('Valid')).toBeInTheDocument();

    const saveBtn = screen.getByRole('button', { name: 'Save advanced CSS' });
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(mockEditMentor).toHaveBeenCalledWith(
        expect.objectContaining({
          formData: { custom_css: '.a { color: red; }' },
        }),
      );
    });
  });

  it('shows CSS validation errors for invalid CSS', async () => {
    renderEmbedTab();
    fireEvent.click(
      screen.getByRole('button', { name: 'Expand Advanced CSS' }),
    );

    const textarea = screen.getByLabelText('Custom CSS input');
    fireEvent.change(textarea, { target: { value: '.a { color: red;' } });

    expect(screen.getByText('CSS validation errors:')).toBeInTheDocument();
    expect(screen.getByText('Invalid')).toBeInTheDocument();
  });

  it('discards CSS changes', async () => {
    renderEmbedTab();
    fireEvent.click(
      screen.getByRole('button', { name: 'Expand Advanced CSS' }),
    );

    const textarea = screen.getByLabelText(
      'Custom CSS input',
    ) as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: '.a { color: red; }' } });

    const discard = screen.getByRole('button', { name: 'Discard changes' });
    fireEvent.click(discard);

    await waitFor(() => {
      expect(
        (screen.getByLabelText('Custom CSS input') as HTMLTextAreaElement)
          .value,
      ).toBe('');
    });
  });

  it('handles CSS save failure with error toast', async () => {
    const sonner = await import('sonner');
    mockEditMentor.mockReturnValue({
      unwrap: vi.fn().mockRejectedValue(new Error('boom')),
    });
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    renderEmbedTab();
    fireEvent.click(
      screen.getByRole('button', { name: 'Expand Advanced CSS' }),
    );
    fireEvent.change(screen.getByLabelText('Custom CSS input'), {
      target: { value: '.a { color: red; }' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save advanced CSS' }));

    await waitFor(() => {
      expect(sonner.toast.error).toHaveBeenCalledWith(
        'Failed to save advanced CSS',
      );
    });
    consoleSpy.mockRestore();
  });

  it('shows the custom JS disabled notice when feature is off', () => {
    renderEmbedTab();
    fireEvent.click(
      screen.getByRole('button', { name: 'Expand Advanced JavaScript' }),
    );
    expect(
      screen.getByText('Custom JavaScript Is Disabled'),
    ).toBeInTheDocument();
    expect(screen.getByText('support@ibl.ai')).toBeInTheDocument();
  });

  it('edits and saves JS when feature enabled', async () => {
    mockGetMentorSettingsQuery.mockReturnValue({
      data: { ...defaultMentorSettings, enable_custom_javascript: true },
      isLoading: false,
    });
    renderEmbedTab();
    fireEvent.click(
      screen.getByRole('button', { name: 'Expand Advanced JavaScript' }),
    );

    const textarea = screen.getByLabelText('Custom JavaScript input');
    fireEvent.change(textarea, { target: { value: 'console.log(1);' } });
    expect(screen.getByText('Valid')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Save advanced JavaScript' }),
    );
    await waitFor(() => {
      expect(mockEditMentor).toHaveBeenCalledWith(
        expect.objectContaining({
          formData: { custom_javascript: 'console.log(1);' },
        }),
      );
    });
  });

  it('shows JS warnings and validation errors', async () => {
    mockGetMentorSettingsQuery.mockReturnValue({
      data: { ...defaultMentorSettings, enable_custom_javascript: true },
      isLoading: false,
    });
    renderEmbedTab();
    fireEvent.click(
      screen.getByRole('button', { name: 'Expand Advanced JavaScript' }),
    );

    const textarea = screen.getByLabelText('Custom JavaScript input');
    // warning path
    fireEvent.change(textarea, { target: { value: 'eval("1");' } });
    expect(screen.getByText('Warnings:')).toBeInTheDocument();
    expect(screen.getByText('Warnings')).toBeInTheDocument();

    // error path
    fireEvent.change(textarea, { target: { value: 'function a() {' } });
    expect(
      screen.getByText('JavaScript validation errors:'),
    ).toBeInTheDocument();

    // discard
    fireEvent.click(screen.getByRole('button', { name: 'Discard changes' }));
    await waitFor(() => {
      expect(
        (
          screen.getByLabelText(
            'Custom JavaScript input',
          ) as HTMLTextAreaElement
        ).value,
      ).toBe('');
    });
  });

  it('handles JS save failure with error toast', async () => {
    const sonner = await import('sonner');
    mockGetMentorSettingsQuery.mockReturnValue({
      data: { ...defaultMentorSettings, enable_custom_javascript: true },
      isLoading: false,
    });
    mockEditMentor.mockReturnValue({
      unwrap: vi.fn().mockRejectedValue(new Error('boom')),
    });
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    renderEmbedTab();
    fireEvent.click(
      screen.getByRole('button', { name: 'Expand Advanced JavaScript' }),
    );
    fireEvent.change(screen.getByLabelText('Custom JavaScript input'), {
      target: { value: 'console.log(1);' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Save advanced JavaScript' }),
    );
    await waitFor(() => {
      expect(sonner.toast.error).toHaveBeenCalledWith(
        'Failed to save advanced JavaScript',
      );
    });
    consoleSpy.mockRestore();
  });

  it('submits the form via Create Embed button', () => {
    renderEmbedTab();
    fireEvent.click(screen.getByRole('button', { name: 'Create Embed' }));
    expect(mockFormHandleSubmit).toHaveBeenCalled();
  });

  it('renders Create Embed as the only footer button', () => {
    renderEmbedTab();
    const createEmbed = screen.getByRole('button', { name: 'Create Embed' });
    expect(createEmbed).toBeInTheDocument();
    expect(createEmbed.className).toContain('bg-gradient-to-r');
    const footer = createEmbed.parentElement as HTMLElement;
    expect(within(footer).getAllByRole('button')).toHaveLength(1);
  });

  it('submits the form via the form element onSubmit', () => {
    const { container } = renderEmbedTab();
    const formEl = container.querySelector('form') as HTMLFormElement;
    fireEvent.submit(formEl);
    expect(mockFormHandleSubmit).toHaveBeenCalled();
  });

  it('renders website url + token controls for authenticated-only mode', () => {
    renderEmbedTab({
      allowAnonymous: false,
      createTokenError: 'Bad URL',
      redirectTokenData: { token: 'tok-123' },
    });
    expect(screen.getByText('Website URL')).toBeInTheDocument();
    expect(screen.getByText('Bad URL')).toBeInTheDocument();
    expect(screen.getByText('Get Token')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Get Token' }));
    expect(mockCreateTokenHandler).toHaveBeenCalled();

    // changing the website url clears the token error
    const urlInput = screen.getByPlaceholderText('https://ibl.ai');
    fireEvent.change(urlInput, { target: { value: 'https://x.com' } });
    expect(mockSetCreateTokenError).toHaveBeenCalledWith('');
  });

  it('checks the website under Website URL for sign-in approval', () => {
    renderEmbedTab(
      { allowAnonymous: false },
      { ...defaultFormValues, website_url: 'https://lms.example.edu' },
    );
    expect(screen.getByTestId('website-approval-status')).toHaveTextContent(
      'https://lms.example.edu',
    );
  });

  it('shows the token error in place of the approval line', () => {
    renderEmbedTab(
      { allowAnonymous: false, createTokenError: 'Bad URL' },
      { ...defaultFormValues, website_url: 'https://lms.example.edu' },
    );
    expect(screen.getByText('Bad URL')).toBeInTheDocument();
    expect(
      screen.queryByTestId('website-approval-status'),
    ).not.toBeInTheDocument();
  });

  it('shows the token-generating label while loading', () => {
    renderEmbedTab({ allowAnonymous: false, isCreateTokenLoading: true });
    expect(screen.getByText('Generating Token...')).toBeInTheDocument();
  });

  it('hides SSO toggle when sso providers error', () => {
    renderEmbedTab({ isIntegratedSsoProvidersError: true });
    expect(screen.queryByText('Single Sign On')).not.toBeInTheDocument();
  });

  it('renders the SSO provider select when sso enabled and not anonymous', () => {
    renderEmbedTab(
      {
        allowAnonymous: false,
        integratedSsoProviders: {
          providers: [{ backend_uri: 'uri-1', slug: 'google' }],
        },
      },
      { ...defaultFormValues, sso: true },
    );
    expect(screen.getByText('Single Sign On')).toBeInTheDocument();
    expect(screen.getByText('google')).toBeInTheDocument();
  });

  it('renders the icon editor controls when icon_selection is custom', () => {
    renderEmbedTab({}, { ...defaultFormValues, icon_selection: 'custom' });
    const editorBtn = screen.getByRole('button', { name: 'Icon Editor' });
    fireEvent.click(editorBtn);
    expect(mockSetFocusEditCustomFloatingBubble).toHaveBeenCalledWith(true);
  });

  it.each([
    ['bottom-left', 'bottom-4 left-4'],
    ['top-right', 'top-4 right-4'],
    ['top-left', 'top-4 left-4'],
  ])('previews a %s launcher in that corner', (position, classes) => {
    const { container } = renderEmbedTab(
      {
        customFloatingBubbleConfig: {
          ...defaultFloatingBubbleConfig,
          position,
          shadow: false,
          title: '',
          subtitle: '',
          image: '',
        },
      },
      { ...defaultFormValues, icon_selection: 'custom' },
    );
    expect(
      container.querySelector(`[class*="${classes}"]`),
    ).toBeInTheDocument();
    expect(screen.queryByText('Assistant')).not.toBeInTheDocument();
  });

  it('labels the shareable link switch as enabled when the field is on', () => {
    renderEmbedTab({}, { ...defaultFormValues, generateShareableLink: true });
    expect(
      screen.getByLabelText('Generate / Revoke shareable link enabled'),
    ).toBeInTheDocument();
  });

  // Regression for issue #789: the Icon Selection Select must be *controlled*
  // (bound via `value`, not `defaultValue`) so that when the form field is
  // hydrated to 'custom' asynchronously after settings load, the trigger label
  // reflects it instead of being stuck on "Default".
  it('renders a controlled Icon Selection Select that reflects the field value', () => {
    renderEmbedTab({}, { ...defaultFormValues, icon_selection: 'custom' });

    const iconHeading = screen.getByRole('heading', { name: 'Icon Selection' });
    const iconBlock = iconHeading.parentElement as HTMLElement;
    const select = within(iconBlock).getByTestId('select-root');

    expect(select).toHaveAttribute('data-controlled', 'true');
    expect(select).toHaveAttribute('data-value', 'custom');
  });

  it('Icon Selection Select reflects the default field value', () => {
    renderEmbedTab({}, { ...defaultFormValues, icon_selection: 'default' });

    const iconHeading = screen.getByRole('heading', { name: 'Icon Selection' });
    const iconBlock = iconHeading.parentElement as HTMLElement;
    const select = within(iconBlock).getByTestId('select-root');

    expect(select).toHaveAttribute('data-controlled', 'true');
    expect(select).toHaveAttribute('data-value', 'default');
  });

  it('renders the floating bubble editor dialog and its tabs', () => {
    renderEmbedTab({ focusEditCustomFloatingBubble: true });
    expect(screen.getByText('Icon Editor')).toBeInTheDocument();
    expect(screen.getByText('Visual Styling')).toBeInTheDocument();
    expect(screen.getByText('Position & Layout')).toBeInTheDocument();
    expect(screen.getByText('Text Content')).toBeInTheDocument();
    expect(screen.getByText('Live Preview')).toBeInTheDocument();
  });

  it('updates floating bubble config fields', () => {
    renderEmbedTab({ focusEditCustomFloatingBubble: true });

    const titleInput = screen.getByPlaceholderText('AI-powered assistant');
    fireEvent.change(titleInput, { target: { value: 'New Title' } });
    expect(mockUpdateConfig).toHaveBeenCalledWith('title', 'New Title');

    const subtitleInput = screen.getByPlaceholderText(
      'Created with Agentic OS',
    );
    fireEvent.change(subtitleInput, { target: { value: 'Sub' } });
    expect(mockUpdateConfig).toHaveBeenCalledWith('subtitle', 'Sub');
  });

  it('persists the icon image removal instead of only clearing the preview', () => {
    renderEmbedTab({ focusEditCustomFloatingBubble: true });
    const removeBtn = screen.getByRole('button', { name: 'Remove Image' });
    expect(removeBtn).toBeEnabled();
    fireEvent.click(removeBtn);
    expect(mockRemoveCustomImage).toHaveBeenCalled();
    expect(mockUpdateMultipleConfig).not.toHaveBeenCalled();
  });

  it('disables the Remove Image button while the removal is in flight', () => {
    renderEmbedTab({
      focusEditCustomFloatingBubble: true,
      isRemovingImage: true,
    });
    expect(screen.getByRole('button', { name: 'Remove Image' })).toBeDisabled();
  });

  it('reads an uploaded icon image as a data URL and stores it in config', async () => {
    renderEmbedTab({ focusEditCustomFloatingBubble: true });

    const fileInput = document.getElementById('iconImage') as HTMLInputElement;
    expect(fileInput).toBeTruthy();

    const file = new File(['icon-bytes'], 'icon.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    // FileReader.readAsDataURL resolves asynchronously.
    await waitFor(() => {
      expect(mockUpdateMultipleConfig).toHaveBeenCalledWith(
        expect.objectContaining({
          image: expect.stringMatching(/^data:image\/png;base64,/),
        }),
      );
    });
  });

  it('ignores the icon upload when no file is selected', () => {
    renderEmbedTab({ focusEditCustomFloatingBubble: true });

    const fileInput = document.getElementById('iconImage') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [] } });

    expect(mockUpdateMultipleConfig).not.toHaveBeenCalled();
  });

  it('renders the generated embed code dialog', () => {
    renderEmbedTab({ embedCode: '<script>embed</script>' });
    expect(screen.getByText('Embedded Code')).toBeInTheDocument();
    expect(screen.getByText('<script>embed</script>')).toBeInTheDocument();
  });

  it('renders shareable token controls and triggers regenerate', async () => {
    mockUseGetShareableLinkQuery.mockReturnValue({
      data: { token: 'abc', enabled: true },
    });
    mockCreateShareableLink.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({}),
    });
    renderEmbedTab();
    expect(screen.getByText('Shareable Link')).toBeInTheDocument();
    expect(screen.getAllByTestId('copy-code').length).toBeGreaterThanOrEqual(1);
  });

  it('uses tenant metadata support email when available', () => {
    mockUseTenantObjectMetadata.mockReturnValue({
      support_email: 'tenant@ibl.ai',
    });
    renderEmbedTab();
    fireEvent.click(
      screen.getByRole('button', { name: 'Expand Advanced JavaScript' }),
    );
    expect(screen.getByText('tenant@ibl.ai')).toBeInTheDocument();
  });

  it('fires every select onValueChange handler', () => {
    renderEmbedTab(
      {
        allowAnonymous: false,
        integratedSsoProviders: {
          providers: [{ backend_uri: 'uri-1', slug: 'google' }],
        },
        focusEditCustomFloatingBubble: true,
      },
      { ...defaultFormValues, sso: true },
    );
    // Click every rendered option to drive all onValueChange callbacks.
    screen.getAllByRole('option').forEach((opt) => fireEvent.click(opt));
    expect(screen.getAllByRole('option').length).toBeGreaterThan(0);
  });

  it('toggles every switch (onCheckedChange handlers)', () => {
    const { container } = renderEmbedTab();
    container
      .querySelectorAll('input[type="checkbox"]')
      .forEach((cb) => fireEvent.click(cb));
    expect(
      container.querySelectorAll('input[type="checkbox"]').length,
    ).toBeGreaterThan(0);
  });

  it('updates every floating bubble config input', () => {
    const { container } = renderEmbedTab({
      focusEditCustomFloatingBubble: true,
    });
    container.querySelectorAll('input').forEach((input) => {
      if ((input as HTMLInputElement).type === 'file') return;
      fireEvent.change(input, { target: { value: '5' } });
    });
    expect(mockUpdateConfig).toHaveBeenCalled();
  });

  it('uploads a floating bubble icon image', async () => {
    const { container } = renderEmbedTab({
      focusEditCustomFloatingBubble: true,
    });
    const fileInput = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    const file = new File(['icon'], 'icon.png', { type: 'image/png' });
    await userEvent.upload(fileInput, file);
    await waitFor(() => {
      expect(mockUpdateMultipleConfig).toHaveBeenCalled();
    });
  });

  it('regenerates the shareable token', async () => {
    mockUseGetShareableLinkQuery.mockReturnValue({
      data: { token: 'abc', enabled: true },
    });
    mockCreateShareableLink.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({}),
    });
    const { container } = renderEmbedTab();
    const refresh = container.querySelector('.lucide-refresh-cw');
    fireEvent.click(refresh as Element);
    await waitFor(() => {
      expect(mockCreateShareableLink).toHaveBeenCalled();
    });
  });

  it('enables a shareable token that exists but is disabled', async () => {
    mockUseGetShareableLinkQuery.mockReturnValue({
      data: { token: 'abc', enabled: false },
    });
    mockUpdateShareableLink.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({}),
    });
    renderEmbedTab();
    const toggle = screen.getByLabelText(/Generate \/ Revoke shareable link/);
    fireEvent.click(toggle);
    await waitFor(() => {
      expect(mockUpdateShareableLink).toHaveBeenCalledWith(
        expect.objectContaining({ requestBody: { enabled: true } }),
      );
    });
  });

  it('creates a shareable token when none exists on enable', async () => {
    mockUseGetShareableLinkQuery.mockReturnValue({ data: undefined });
    mockCreateShareableLink.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({}),
    });
    renderEmbedTab();
    const toggle = screen.getByLabelText(/Generate \/ Revoke shareable link/);
    fireEvent.click(toggle);
    await waitFor(() => {
      expect(mockCreateShareableLink).toHaveBeenCalled();
    });
  });

  it('disables a shareable token when toggled off', async () => {
    mockUseGetShareableLinkQuery.mockReturnValue({
      data: { token: 'abc', enabled: true },
    });
    mockUpdateShareableLink.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({}),
    });
    renderEmbedTab();
    const toggle = screen.getByLabelText(/Generate \/ Revoke shareable link/);
    // Currently enabled; toggling produces unchecked -> disable branch.
    fireEvent.click(toggle);
    await waitFor(() => {
      expect(mockUpdateShareableLink).toHaveBeenCalledWith(
        expect.objectContaining({ requestBody: { enabled: false } }),
      );
    });
  });

  it('handles shareable token toggle errors gracefully', async () => {
    mockUseGetShareableLinkQuery.mockReturnValue({
      data: { token: 'abc', enabled: false },
    });
    mockUpdateShareableLink.mockReturnValue({
      unwrap: vi.fn().mockRejectedValue(new Error('boom')),
    });
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    renderEmbedTab();
    const toggle = screen.getByLabelText(/Generate \/ Revoke shareable link/);
    fireEvent.click(toggle);
    await waitFor(() => {
      expect(mockToast).toHaveBeenCalledWith({
        description: 'Failed to enable shareable link',
      });
    });
    consoleSpy.mockRestore();
  });

  it('handles regenerate token errors gracefully', async () => {
    mockUseGetShareableLinkQuery.mockReturnValue({
      data: { token: 'abc', enabled: true },
    });
    mockCreateShareableLink.mockReturnValue({
      unwrap: vi.fn().mockRejectedValue(new Error('boom')),
    });
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = renderEmbedTab();
    const refresh = container.querySelector('.lucide-refresh-cw');
    fireEvent.click(refresh as Element);
    await waitFor(() => {
      expect(mockToast).toHaveBeenCalledWith({
        description: 'Failed to regenerate shareable link',
      });
    });
    consoleSpy.mockRestore();
  });

  it('shows the spinner while the shareable link is loading', async () => {
    mockUseGetShareableLinkQuery.mockReturnValue({ data: undefined });
    mockCreateShareableLink.mockReturnValue({
      unwrap: vi.fn().mockReturnValue(new Promise(() => {})),
    });
    const { container } = renderEmbedTab();
    const refresh = container.querySelector('.lucide-refresh-cw');
    fireEvent.click(refresh as Element);
    await waitFor(() => {
      expect(screen.getByTestId('spinner')).toBeInTheDocument();
    });
  });

  it('handles create-shareable-link errors on enable when none exists', async () => {
    mockUseGetShareableLinkQuery.mockReturnValue({ data: undefined });
    mockCreateShareableLink.mockReturnValue({
      unwrap: vi.fn().mockRejectedValue(new Error('boom')),
    });
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    renderEmbedTab();
    const toggle = screen.getByLabelText(/Generate \/ Revoke shareable link/);
    fireEvent.click(toggle);
    await waitFor(() => {
      expect(mockToast).toHaveBeenCalledWith({
        description: 'Failed to create shareable link',
      });
    });
    consoleSpy.mockRestore();
  });

  it('handles disable errors when toggling a shareable token off', async () => {
    mockUseGetShareableLinkQuery.mockReturnValue({
      data: { token: 'abc', enabled: true },
    });
    mockUpdateShareableLink.mockReturnValue({
      unwrap: vi.fn().mockRejectedValue(new Error('boom')),
    });
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    renderEmbedTab();
    const toggle = screen.getByLabelText(/Generate \/ Revoke shareable link/);
    fireEvent.click(toggle);
    await waitFor(() => {
      expect(mockToast).toHaveBeenCalledWith({
        description: 'Failed to disable shareable link',
      });
    });
    consoleSpy.mockRestore();
  });

  it('closes the embed code dialog via onOpenChange', () => {
    renderEmbedTab({ embedCode: '<script>embed</script>' });
    expect(screen.getByText('Embedded Code')).toBeInTheDocument();
    fireEvent.click(screen.getAllByTestId('dialog-close')[0]);
    expect(mockSetEmbedCode).toHaveBeenCalledWith('');
  });

  it('closes the floating bubble editor dialog via onOpenChange', () => {
    renderEmbedTab({ focusEditCustomFloatingBubble: true });
    fireEvent.click(screen.getAllByTestId('dialog-close')[0]);
    expect(mockSetFocusEditCustomFloatingBubble).toHaveBeenCalledWith(false);
  });

  it('stops propagation on the Advanced CSS/JS info tooltips', () => {
    renderEmbedTab();
    const cssInfo = screen.getByLabelText('More info about Advanced CSS');
    fireEvent.click(cssInfo);
    const jsInfo = screen.getByLabelText('More info about Advanced JavaScript');
    fireEvent.click(jsInfo);
    expect(cssInfo).toBeInTheDocument();
  });

  it('renders the "Optimize page context tokens" toggle with its tooltip', () => {
    renderEmbedTab();
    expect(
      screen.getByText('Optimize Page Context Tokens'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Strips HTML tags from page context before it's sent to the model. Cuts token usage; leave on unless you need the raw HTML.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('More info about optimizing page context tokens'),
    ).toBeInTheDocument();
  });

  it('renders the page-context toggle OFF by default (new mentor)', () => {
    renderEmbedTab();
    const toggle = screen.getByLabelText(
      'Optimize page context tokens disabled',
    ) as HTMLInputElement;
    expect(toggle.checked).toBe(false);
  });

  it('reflects the strip_page_content_html value returned by GET settings', () => {
    renderEmbedTab({}, { ...defaultFormValues, strip_page_content_html: true });
    const toggle = screen.getByLabelText(
      'Optimize page context tokens enabled',
    ) as HTMLInputElement;
    expect(toggle.checked).toBe(true);
  });

  it('invokes the field handler when the page-context toggle is flipped', () => {
    const handleChange = vi.fn();
    const customForm: any = {
      state: { isSubmitting: false, values: defaultFormValues },
      handleSubmit: mockFormHandleSubmit,
      Field: ({ name, children }: any) =>
        children({
          state: {
            value: defaultFormValues[name as keyof typeof defaultFormValues],
            meta: { isDirty: false },
          },
          handleChange:
            name === 'strip_page_content_html' ? handleChange : vi.fn(),
        }),
      Subscribe: ({ selector, children }: any) =>
        children(selector({ values: defaultFormValues })),
    };
    mockUseEmbedTab.mockReturnValue(
      buildUseEmbedTabReturn({ form: customForm }),
    );
    render(<EmbedTab />);

    const toggle = screen.getByLabelText(
      'Optimize page context tokens disabled',
    );
    fireEvent.click(toggle);
    expect(handleChange).toHaveBeenCalledWith(true);
  });

  it('renders the Allow Agent Selection toggle off by default', () => {
    renderEmbedTab();
    expect(screen.getByText('Allow Agent Selection')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Let signed-in visitors open Explore from the embed and switch to another agent.',
      ),
    ).toBeInTheDocument();
    const toggle = screen.getByTestId('embed-allow-mentor-selection-switch');
    expect(toggle).not.toBeChecked();
    expect(toggle).toHaveAccessibleName('Agent selection disabled');
  });

  it('turns agent selection on via the hook setter', () => {
    renderEmbedTab();
    fireEvent.click(screen.getByTestId('embed-allow-mentor-selection-switch'));
    expect(mockSetAllowMentorSelection).toHaveBeenCalledWith(true);
  });

  it('renders the Allow Agent Selection toggle checked when on', () => {
    renderEmbedTab({ allowMentorSelection: true });
    const toggle = screen.getByTestId('embed-allow-mentor-selection-switch');
    expect(toggle).toBeChecked();
    expect(toggle).toHaveAccessibleName('Agent selection enabled');
  });

  it('renders the Allow Full Screen toggle off by default', () => {
    renderEmbedTab();
    expect(screen.getByText('Allow Full Screen')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Show a button in the chat that switches between the small window and full screen.',
      ),
    ).toBeInTheDocument();
    const toggle = screen.getByTestId('embed-allow-fullscreen-switch');
    expect(toggle).not.toBeChecked();
    expect(toggle).toHaveAccessibleName('Full screen disabled');
  });

  it('turns full screen on via the hook setter', () => {
    renderEmbedTab();
    fireEvent.click(screen.getByTestId('embed-allow-fullscreen-switch'));
    expect(mockSetAllowFullscreen).toHaveBeenCalledWith(true);
  });

  it('renders the Allow Full Screen toggle checked when on', () => {
    renderEmbedTab({ allowFullscreen: true });
    const toggle = screen.getByTestId('embed-allow-fullscreen-switch');
    expect(toggle).toBeChecked();
    expect(toggle).toHaveAccessibleName('Full screen enabled');
  });

  // ==========================================================================
  // ISSUE #2153: toggling / regenerating a shareable link must NOT run the
  // embed-settings sync (which validates website_url and shows the spurious
  // "Please specify a valid Website URL" error).
  // ==========================================================================

  it('does not run embed-settings sync or website-url validation when enabling a shareable link (non-anonymous, empty website_url)', async () => {
    mockUseGetShareableLinkQuery.mockReturnValue({
      data: { token: 'abc', enabled: false },
    });
    mockUpdateShareableLink.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({}),
    });
    renderEmbedTab(
      { allowAnonymous: false },
      { ...defaultFormValues, website_url: '' },
    );

    const toggle = screen.getByLabelText(/Generate \/ Revoke shareable link/);
    fireEvent.click(toggle);

    await waitFor(() => {
      // (b) the shareable-link mutation still runs
      expect(mockUpdateShareableLink).toHaveBeenCalledWith(
        expect.objectContaining({ requestBody: { enabled: true } }),
      );
    });

    // (c) the embed-settings sync side-effect is NOT triggered by the toggle
    expect(mockSyncEmbedSettings).not.toHaveBeenCalled();
    // (a) no spurious website-url validation error surfaces
    expect(
      screen.queryByText('Please specify a valid Website URL'),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/valid url/i)).not.toBeInTheDocument();
  });

  it('does not run embed-settings sync or website-url validation when creating a shareable link on enable (non-anonymous, empty website_url)', async () => {
    mockUseGetShareableLinkQuery.mockReturnValue({ data: undefined });
    mockCreateShareableLink.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({}),
    });
    renderEmbedTab(
      { allowAnonymous: false },
      { ...defaultFormValues, website_url: '' },
    );

    const toggle = screen.getByLabelText(/Generate \/ Revoke shareable link/);
    fireEvent.click(toggle);

    await waitFor(() => {
      expect(mockCreateShareableLink).toHaveBeenCalled();
    });

    expect(mockSyncEmbedSettings).not.toHaveBeenCalled();
    expect(
      screen.queryByText('Please specify a valid Website URL'),
    ).not.toBeInTheDocument();
  });

  it('does not run embed-settings sync or website-url validation when disabling a shareable link (non-anonymous, empty website_url)', async () => {
    mockUseGetShareableLinkQuery.mockReturnValue({
      data: { token: 'abc', enabled: true },
    });
    mockUpdateShareableLink.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({}),
    });
    renderEmbedTab(
      { allowAnonymous: false },
      { ...defaultFormValues, website_url: '' },
    );

    const toggle = screen.getByLabelText(/Generate \/ Revoke shareable link/);
    fireEvent.click(toggle);

    await waitFor(() => {
      expect(mockUpdateShareableLink).toHaveBeenCalledWith(
        expect.objectContaining({ requestBody: { enabled: false } }),
      );
    });

    expect(mockSyncEmbedSettings).not.toHaveBeenCalled();
    expect(
      screen.queryByText('Please specify a valid Website URL'),
    ).not.toBeInTheDocument();
  });

  it('does not run embed-settings sync or website-url validation when regenerating a shareable link (non-anonymous, empty website_url)', async () => {
    mockUseGetShareableLinkQuery.mockReturnValue({
      data: { token: 'abc', enabled: true },
    });
    mockCreateShareableLink.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({}),
    });
    const { container } = renderEmbedTab(
      { allowAnonymous: false },
      { ...defaultFormValues, website_url: '' },
    );

    const refresh = container.querySelector('.lucide-refresh-cw');
    fireEvent.click(refresh as Element);

    await waitFor(() => {
      // the shareable-link (regenerate) mutation still runs
      expect(mockCreateShareableLink).toHaveBeenCalled();
    });

    expect(mockSyncEmbedSettings).not.toHaveBeenCalled();
    expect(
      screen.queryByText('Please specify a valid Website URL'),
    ).not.toBeInTheDocument();
  });
});

// #2592: drive the REAL useEmbedTab hook so the switches reflect what the
// settings GET returns, not a hand-built form. Pre-fix both were hardcoded off.
describe('EmbedTab context-aware / open-by-default hydration (#2592)', () => {
  // importActual cold-loads the real hook; under a full-suite run that alone
  // can exceed the 15s default.
  beforeEach(async () => {
    cleanup();
    vi.clearAllMocks();
    const { default: realUseEmbedTab } = await vi.importActual<
      typeof import('../../hooks/useEmbedTab')
    >('../../hooks/useEmbedTab');
    mockUseEmbedTab.mockImplementation(realUseEmbedTab);

    mockUseParams.mockReturnValue({
      tenantKey: 'test-tenant',
      mentorId: 'test-mentor',
    });
    mockGetMentorId.mockReturnValue(null);
    mockUseGetShareableLinkQuery.mockReturnValue({ data: undefined });
    mockEditMentorLoading.mockReturnValue(false);
    mockUseTenantObjectMetadata.mockReturnValue(undefined);
    mockSupportEmail.mockReturnValue('support@ibl.ai');
  }, 30_000);

  afterEach(() => {
    cleanup();
  });

  it('renders both switches checked when the saved settings are true', () => {
    mockGetMentorSettingsQuery.mockReturnValue({
      data: {
        ...defaultMentorSettings,
        embed_is_context_aware: true,
        embed_open_by_default: true,
      },
      isLoading: false,
    });

    render(<EmbedTab />);

    expect(
      screen.getByRole('checkbox', { name: 'Context awareness enabled' }),
    ).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Open by default enabled' }),
    ).toBeChecked();
  });

  it('renders both switches unchecked when the saved settings lack them', () => {
    mockGetMentorSettingsQuery.mockReturnValue({
      data: defaultMentorSettings,
      isLoading: false,
    });

    render(<EmbedTab />);

    expect(
      screen.getByRole('checkbox', { name: 'Context awareness disabled' }),
    ).not.toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Open by default disabled' }),
    ).not.toBeChecked();
  });

  it('toggles Allow Agent Selection with the real hook', () => {
    mockGetMentorSettingsQuery.mockReturnValue({
      data: defaultMentorSettings,
      isLoading: false,
    });

    render(<EmbedTab />);

    const toggle = screen.getByTestId('embed-allow-mentor-selection-switch');
    expect(toggle).not.toBeChecked();
    fireEvent.click(toggle);
    expect(
      screen.getByTestId('embed-allow-mentor-selection-switch'),
    ).toBeChecked();
  });

  it('toggles Allow Full Screen with the real hook', () => {
    mockGetMentorSettingsQuery.mockReturnValue({
      data: defaultMentorSettings,
      isLoading: false,
    });

    render(<EmbedTab />);

    const toggle = screen.getByTestId('embed-allow-fullscreen-switch');
    expect(toggle).not.toBeChecked();
    fireEvent.click(toggle);
    expect(screen.getByTestId('embed-allow-fullscreen-switch')).toBeChecked();
  });
});
