import { describe, expect, it } from 'vitest';
import { HTML_PREVIEW_DOCUMENT } from '@iblai/iblai-js/security';

import { GET } from '../route';

function policyOf(response: Response): string {
  return response.headers.get('Content-Security-Policy') ?? '';
}

describe('GET /api/html-preview', () => {
  it('answers 200 with the SDK preview page as html', async () => {
    const response = GET();

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toMatch(/^text\/html\b/);
    expect(await response.text()).toBe(HTML_PREVIEW_DOCUMENT);
  });

  it('sends exactly one policy, which sandboxes the page and runs inline scripts', () => {
    const response = GET();
    // Policies in one header are separated by commas, and a browser applies
    // every one of them.
    const policies = policyOf(response).split(',');

    expect(policies).toHaveLength(1);
    const directives = policies[0].split(';').map((d) => d.trim());
    expect(directives).toContain('sandbox allow-scripts');
    expect(directives.find((d) => d.startsWith('script-src '))).toContain(
      "script-src 'unsafe-inline'",
    );
    expect(
      response.headers.get('Content-Security-Policy-Report-Only'),
    ).toBeNull();
  });

  it('sends no nonce, beside which a browser ignores the inline allowance', () => {
    const policy = policyOf(GET());

    expect(policy).toContain("script-src 'unsafe-inline'");
    expect(policy).not.toMatch(/'nonce-|'strict-dynamic'|'sha(256|384|512)-/);
  });
});
