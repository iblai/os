import { configureHtmlPreview } from '@iblai/iblai-js/web-containers';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

// With a base path the app serves every route with a trailing slash, and the
// other form would answer with a redirect first.
export const HTML_PREVIEW_FRAME_URL = `${basePath}/api/html-preview${basePath ? '/' : ''}`;

// At load, not in an effect: it also puts the SDK's guard against a previewed
// page's messages ahead of every listener the app adds once it mounts.
configureHtmlPreview({ frameUrl: HTML_PREVIEW_FRAME_URL });
