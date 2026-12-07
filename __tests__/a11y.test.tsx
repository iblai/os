import { vi } from 'vitest';
import { Provider } from 'react-redux';
import { testAccessibility, createTestStore } from './a11y-test-utils';

import { CopyButtonIcon } from '@/components/copy-button-icon';

// Mock Next.js navigation to prevent null searchParams
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
  usePathname: () => '/test',
  useParams: () => ({}),
}));

testAccessibility(
  '[CopyButtonIcon]: has no accessibility violations',
  <Provider store={createTestStore()}>
    <CopyButtonIcon text="hello" />
  </Provider>,
);
