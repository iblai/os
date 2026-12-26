import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('next/navigation', () => ({
  useParams: () => ({ tenantKey: 'acme', credential_id: 'a%201' }),
}));
const tenantLogo = vi.hoisted(() =>
  vi.fn((..._args: unknown[]) => 'https://cdn/logo.png'),
);
vi.mock('@iblai/iblai-js/web-containers', () => ({
  useTenantLogo: (...args: unknown[]) => tenantLogo(...args),
}));
vi.mock('@/lib/config', () => ({ config: { dmUrl: () => 'https://dm.test' } }));
vi.mock('@/components/certificates/public-certificate', () => ({
  PublicCertificate: (props: {
    entityId: string;
    logo?: string | null;
    inApp?: boolean;
  }) => (
    <div
      data-testid="public-certificate"
      data-entity={props.entityId}
      data-logo={props.logo ?? ''}
      data-in-app={String(!!props.inApp)}
    />
  ),
}));

const PageModule = await import('../page');
const Page = PageModule.default;

describe('in-app certificate page', () => {
  it('is rendered per request', () => {
    expect(PageModule.dynamic).toBe('force-dynamic');
  });

  it('shows the decoded certificate inside the app with the tenant logo', () => {
    render(<Page />);
    expect(tenantLogo).toHaveBeenCalledWith('acme', 'https://dm.test');
    const certificate = screen.getByTestId('public-certificate');
    expect(certificate).toHaveAttribute('data-entity', 'a 1');
    expect(certificate).toHaveAttribute('data-logo', 'https://cdn/logo.png');
    expect(certificate).toHaveAttribute('data-in-app', 'true');
  });
});
