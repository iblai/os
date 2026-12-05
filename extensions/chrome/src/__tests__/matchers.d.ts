// jest-dom's matchers (toBeInTheDocument, toHaveClass, …) on vitest's expect,
// for this tsconfig; the runtime registration is the test setup's
// `@testing-library/jest-dom` import.
//
// Declared here rather than left to `@testing-library/jest-dom/vitest`, whose
// own augmentation does not reach vitest's Assertion in every install layout —
// it resolved in the app's node_modules and not in the package's.
import type { TestingLibraryMatchers } from '@testing-library/jest-dom/matchers';

declare module 'vitest' {
  interface Assertion<T = unknown> extends TestingLibraryMatchers<T, void> {}
  interface AsymmetricMatchersContaining
    extends TestingLibraryMatchers<unknown, void> {}
}
