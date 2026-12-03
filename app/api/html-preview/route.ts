import { createHtmlPreviewResponse } from '@iblai/iblai-js/security';

// Must stay under /api: the CSP middleware skips that prefix. Under its
// matcher the middleware's policy would take this answer's place, and the
// previewed file would not run.
export function GET() {
  return createHtmlPreviewResponse();
}
