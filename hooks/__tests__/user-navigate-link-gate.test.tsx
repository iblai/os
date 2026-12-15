import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, cleanup, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';

import { useNavigate } from '@/hooks/user-navigate';
import { modalReducer, type ModalInfo } from '@/features/navigation/slice';
import { mentorApiSlice } from '@iblai/iblai-js/data-layer';

vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn() }));

let mockSearchParamsRaw = '';
const pushMock = vi.fn();
const replaceMock = vi.fn();
let verdicts: Record<string, string> = {};

vi.mock('@/hooks/use-modal-link-access', () => ({
  useModalLinkAccess: (stack: { name: string }[]) =>
    stack.map((modal) => verdicts[modal.name] ?? 'denied'),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
  usePathname: () => '/platform/tenant123/mentor456',
  useParams: () => ({ tenantKey: 'tenant123', mentorId: 'mentor456' }),
  useSearchParams: () => new URLSearchParams(mockSearchParamsRaw),
}));

vi.mock('@/hooks/use-user', () => ({ useUsername: () => 'testuser' }));

vi.mock('@/lib/eventBus', () => ({
  default: { emit: vi.fn() },
  RemoteEvents: {},
}));

vi.mock('@iblai/iblai-js/web-utils', () => ({
  useShowFreeTrialDialog: () => vi.fn(),
  useTenantContext: () => ({ setDetermineUserPath: vi.fn() }),
}));

vi.mock('@/hooks/use-local-storage', () => ({
  useLocalStorage: () => [{}, vi.fn()],
}));

function createTestStore() {
  return configureStore({
    reducer: {
      modals: modalReducer,
      [mentorApiSlice.reducerPath]: mentorApiSlice.reducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ serializableCheck: false }).concat(
        mentorApiSlice.middleware,
      ),
  });
}

let api: ReturnType<typeof useNavigate>;
const exposeApi = (value: ReturnType<typeof useNavigate>) => {
  api = value;
};
function Harness() {
  exposeApi(useNavigate());
  return null;
}

function renderWithLink(stack: ModalInfo[] | null, extra = '') {
  const params = new URLSearchParams(extra);
  if (stack) params.set('modal', JSON.stringify(stack));
  mockSearchParamsRaw = params.toString();
  const store = createTestStore();
  const view = render(
    <Provider store={store}>
      <Harness />
    </Provider>,
  );
  const rerender = () =>
    view.rerender(
      <Provider store={store}>
        <Harness />
      </Provider>,
    );
  return { store, rerender };
}

const lastReplacedModal = () => {
  const target: string = replaceMock.mock.calls.at(-1)?.[0];
  const [, query = ''] = target.split('?');
  return new URLSearchParams(query).get('modal');
};

describe('useNavigate — ?modal= links', () => {
  beforeEach(() => {
    cleanup();
    pushMock.mockReset();
    replaceMock.mockReset();
    verdicts = {};
  });

  it('opens a window the link may open', () => {
    verdicts = { invite_user: 'allowed' };
    const { store } = renderWithLink([{ name: 'invite_user' }]);
    expect(store.getState().modals.modalStack).toEqual([
      { name: 'invite_user' },
    ]);
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it('drops a refused window and clears the param, keeping other params', () => {
    const { store } = renderWithLink([{ name: 'invite_user' }], 'foo=bar');
    expect(store.getState().modals.modalStack).toEqual([]);
    expect(replaceMock).toHaveBeenCalledTimes(1);
    expect(replaceMock).toHaveBeenCalledWith(
      '/platform/tenant123/mentor456?foo=bar',
      { scroll: false },
    );
  });

  it('removes the query string entirely when nothing else is left', () => {
    renderWithLink([{ name: 'settings' }]);
    expect(replaceMock).toHaveBeenCalledWith('/platform/tenant123/mentor456', {
      scroll: false,
    });
  });

  it('keeps the windows that are allowed when only some are refused', () => {
    verdicts = { no_mentor_selected: 'allowed' };
    renderWithLink([{ name: 'no_mentor_selected' }, { name: 'settings' }]);
    expect(JSON.parse(lastReplacedModal()!)).toEqual([
      { name: 'no_mentor_selected' },
    ]);
  });

  it('waits on a pending answer, then opens once it is allowed', () => {
    verdicts = { create_mentor: 'pending' };
    const { store, rerender } = renderWithLink([{ name: 'create_mentor' }]);
    expect(store.getState().modals.modalStack).toEqual([]);
    expect(replaceMock).not.toHaveBeenCalled();

    verdicts = { create_mentor: 'allowed' };
    rerender();
    expect(store.getState().modals.modalStack).toEqual([
      { name: 'create_mentor' },
    ]);
  });

  it('clears a pending link once it is refused', () => {
    verdicts = { create_mentor: 'pending' };
    const { store, rerender } = renderWithLink([{ name: 'create_mentor' }]);
    verdicts = { create_mentor: 'denied' };
    rerender();
    expect(store.getState().modals.modalStack).toEqual([]);
    expect(replaceMock).toHaveBeenCalledTimes(1);
  });

  it('does not rewrite the URL again on re-render while it settles', () => {
    const { rerender } = renderWithLink([{ name: 'invite_user' }]);
    rerender();
    rerender();
    expect(replaceMock).toHaveBeenCalledTimes(1);
  });

  it('never gates a window the page opened itself', () => {
    const { rerender } = renderWithLink(null);
    act(() => api.openInviteUserModal());
    const pushed: string = pushMock.mock.calls.at(-1)?.[0];
    mockSearchParamsRaw = pushed.split('?')[1];
    rerender();
    expect(replaceMock).not.toHaveBeenCalled();
    expect(api.modalStack).toEqual([{ name: 'invite_user' }]);
  });

  it('never gates the edit window opened on a newly made agent', () => {
    const { rerender } = renderWithLink(null);
    const stack = [{ name: 'edit_mentor', tab: 'settings' }];
    act(() =>
      api.navigateToMentor('forked-agent', `modal=${JSON.stringify(stack)}`),
    );
    mockSearchParamsRaw = new URLSearchParams({
      modal: JSON.stringify(stack),
    }).toString();
    rerender();
    expect(replaceMock).not.toHaveBeenCalled();
    expect(api.modalStack).toEqual(stack);
  });

  it('never gates closing or switching tabs of an open window', () => {
    verdicts = { edit_mentor: 'allowed', add_prompt: 'allowed' };
    const { rerender } = renderWithLink([
      { name: 'edit_mentor' },
      { name: 'add_prompt' },
    ]);
    verdicts = {};
    act(() => api.closeModal());
    mockSearchParamsRaw = pushMock.mock.calls.at(-1)?.[0].split('?')[1];
    rerender();
    act(() => api.changeModalTab('llm'));
    mockSearchParamsRaw = pushMock.mock.calls.at(-1)?.[0].split('?')[1];
    rerender();
    expect(replaceMock).not.toHaveBeenCalled();
    expect(api.modalStack).toEqual([{ name: 'edit_mentor', tab: 'llm' }]);
  });
});
