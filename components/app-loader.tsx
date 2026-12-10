'use client';

import { WorkspaceLoader } from '@iblai/iblai-js/web-containers';

/**
 * The app-level loading state: the SDK's WorkspaceLoader (the rising skyline). A
 * Client Component, so Server Components such as the root layout and
 * `loading.tsx` can show it without pulling the SDK barrel across the server
 * boundary. The layout also renders one inside `#initial-loader`, the cover
 * that stays up until a page calls hideInitialLoader(): being plain SVG and
 * CSS, the skyline animates there before React hydrates.
 */
export function AppLoader() {
  return <WorkspaceLoader />;
}
