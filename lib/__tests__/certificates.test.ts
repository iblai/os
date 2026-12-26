import { describe, it, expect } from 'vitest';

import {
  inAppCertificatePath,
  publicCertificatePath,
  publicCertificateUrl,
} from '@/lib/certificates';

describe('certificate paths', () => {
  it('addresses the public page, its absolute URL and the in-app page by an encoded id', () => {
    expect(publicCertificatePath('a/b c')).toBe('/certificates/a%2Fb%20c');
    expect(publicCertificateUrl('a1')).toBe(
      `${window.location.origin}/certificates/a1`,
    );
    expect(inAppCertificatePath('acme', 'a 1')).toBe(
      '/platform/acme/credentials/a%201',
    );
  });
});
