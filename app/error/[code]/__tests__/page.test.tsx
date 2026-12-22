import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { customErrorMessages } from '@/lib/error';

const params: Record<string, string> = { code: '500' };
let query = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useParams: () => params,
  useSearchParams: () => query,
}));

const hideInitialLoader = vi.fn();
vi.mock('@/lib/initial-loader', () => ({
  hideInitialLoader: () => hideInitialLoader(),
}));

let tenantMetadata: { support_email?: string } | null = null;
vi.mock('@/hooks/use-tenant-object-metadata', () => ({
  useTenantObjectMetadata: () => tenantMetadata,
}));

// Reports on every render, like the shared page does.
vi.mock('@iblai/iblai-js/web-containers/next', () => ({
  ErrorPage: ({
    errorCode,
    customTitle,
    customDescription,
    showHomeButton,
    supportEmail,
  }: {
    errorCode: string;
    customTitle?: string;
    customDescription?: string;
    showHomeButton: boolean;
    supportEmail: string;
  }) => {
    console.error(`Error page shown to user: ${customTitle ?? 'default'}`);
    return (
      <div data-testid="shared-error-page">
        <span data-testid="code">{errorCode}</span>
        <span data-testid="header">{customTitle ?? ''}</span>
        <span data-testid="message">{customDescription ?? ''}</span>
        <span data-testid="home">{String(showHomeButton)}</span>
        <span data-testid="support">{supportEmail}</span>
      </div>
    );
  },
}));

const ErrorPage = (await import('../page')).default;

let logged: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  logged = vi.spyOn(console, 'error').mockImplementation(() => {});
  params.code = '500';
  query = new URLSearchParams();
  tenantMetadata = null;
  hideInitialLoader.mockClear();
});

afterEach(() => {
  cleanup();
  logged.mockRestore();
});

describe('error page', () => {
  it('hides the initial loader once, so the page is not painted under it', () => {
    render(<ErrorPage />);
    expect(hideInitialLoader).toHaveBeenCalledTimes(1);
  });

  it('renders any other known error through the shared page', () => {
    params.code = '404';
    query = new URLSearchParams({
      errorType: customErrorMessages.mentorNotFound.key,
    });
    render(<ErrorPage />);
    expect(screen.getByTestId('code')).toHaveTextContent('404');
    expect(screen.getByTestId('header')).toHaveTextContent(
      customErrorMessages.mentorNotFound.header,
    );
    expect(screen.getByTestId('message')).toHaveTextContent(
      customErrorMessages.mentorNotFound.message,
    );
    expect(screen.getByTestId('home')).toHaveTextContent('true');
  });

  it('says nothing it does not know when the error type is absent or unknown', () => {
    query = new URLSearchParams({ errorType: 'somethingElse' });
    render(<ErrorPage />);
    expect(screen.getByTestId('header')).toBeEmptyDOMElement();
    expect(screen.getByTestId('message')).toBeEmptyDOMElement();

    cleanup();
    query = new URLSearchParams();
    render(<ErrorPage />);
    expect(screen.getByTestId('header')).toBeEmptyDOMElement();
  });

  // An embed has no home to go to: the button would navigate the host page.
  it('offers no home button in an embed', () => {
    query = new URLSearchParams({ embed: 'true' });
    render(<ErrorPage />);
    expect(screen.getByTestId('home')).toHaveTextContent('false');
  });

  // Contact Support must reach whoever can act — the organization's own
  // address when it set one, ours only as the fallback.
  it('prefers the organization support address over ours', () => {
    tenantMetadata = { support_email: 'help@acme.test' };
    render(<ErrorPage />);
    expect(screen.getByTestId('support')).toHaveTextContent('help@acme.test');

    cleanup();
    tenantMetadata = { support_email: '' };
    render(<ErrorPage />);
    expect(screen.getByTestId('support')).not.toHaveTextContent(
      'help@acme.test',
    );
    expect(screen.getByTestId('support').textContent).toContain('@');
  });

  it('reports the error once, with the text the user reads, however often the page renders', () => {
    params.code = '404';
    query = new URLSearchParams({
      errorType: customErrorMessages.mentorNotFound.key,
    });
    const { rerender } = render(<ErrorPage />);
    rerender(<ErrorPage />);
    expect(logged.mock.calls).toEqual([
      ['Error page shown to user: Agent Not Found'],
    ]);
  });
});
