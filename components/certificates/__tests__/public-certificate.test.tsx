import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const replace = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));
vi.mock('@/lib/config', () => ({
  config: {
    dmUrl: () => 'https://dm.test',
    skillsUrl: () => 'https://skills.test',
  },
}));
const hideInitialLoader = vi.hoisted(() => vi.fn());
vi.mock('@/lib/initial-loader', () => ({ hideInitialLoader }));
const page = vi.hoisted(() => vi.fn());
vi.mock('@iblai/iblai-js/web-containers', () => ({
  PublicCertificate: (props: Record<string, unknown>) => {
    page(props);
    return <div data-testid="sdk-certificate" />;
  },
}));

import { PublicCertificate } from '../public-certificate';

describe('PublicCertificate', () => {
  beforeEach(() => {
    page.mockReset();
    replace.mockReset();
  });

  it("renders the SDK's certificate page against this app's DM and routes", () => {
    render(
      <PublicCertificate
        entityId="a 1"
        logo="https://cdn/logo.png"
        platformName="Acme"
      />,
    );
    expect(screen.getByTestId('sdk-certificate')).toBeInTheDocument();
    expect(hideInitialLoader).toHaveBeenCalled();
    const props = page.mock.calls[0][0] as {
      inAppHref: (tenant: string) => string;
      onNavigate: (href: string) => void;
    };
    expect(props).toMatchObject({
      entityId: 'a 1',
      apiBaseUrl: 'https://dm.test',
      logo: 'https://cdn/logo.png',
      platformName: 'Acme',
      lmsUrl: 'https://skills.test',
      inApp: false,
    });
    expect(props.inAppHref('acme')).toBe('/platform/acme/credentials/a%201');
    props.onNavigate('/platform/acme/credentials/a%201');
    expect(replace).toHaveBeenCalledWith('/platform/acme/credentials/a%201');
  });

  it('passes the in-app mode through', () => {
    render(<PublicCertificate entityId="a1" inApp />);
    expect(page.mock.calls[0][0]).toMatchObject({
      entityId: 'a1',
      inApp: true,
    });
  });
});
