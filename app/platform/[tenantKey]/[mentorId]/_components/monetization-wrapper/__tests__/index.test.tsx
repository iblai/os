import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  act,
  render,
  screen,
  fireEvent,
  waitFor,
} from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { toast } from 'sonner';
import {
  monetizationSlice,
  setDisplayMonetizationCheckoutModal,
  setTopBannerOptions,
  showMonetizationCheckoutModal,
  topBannerReducer,
} from '@iblai/iblai-js/web-utils';
import { createTranslator } from 'next-intl';
import {
  ACCESS_CHECK_WAIT_TIMEOUT_MS,
  beginMonetizationAccessCheck,
  clearMonetizationAccessCheck,
  getMonetizationAccessStatus,
  monetizationAccessKey,
  rememberPurchaseReturn,
  requestMonetizationPaywall,
  settleMonetizationAccessCheck,
} from '@/hooks/monetization/access-gate';
import en from '@/messages/en.json';
import es from '@/messages/es.json';
import fr from '@/messages/fr.json';
import zh from '@/messages/zh.json';
import { MonetizationWrapper } from '../index';

let mockIsPreviewMode = false;
vi.mock('@/hooks/use-is-preview-mode', () => ({
  useIsPreviewMode: () => mockIsPreviewMode,
}));

const AGENT_ID = '7c7c3246-69d9-4299-aba9-8f03de72de12';
let mockParams = { tenantKey: 'babatunde', mentorId: AGENT_ID };
vi.mock('next/navigation', () => ({
  useParams: () => mockParams,
}));

let mockStripeActivated = false;
vi.mock('@iblai/iblai-js/web-utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@iblai/iblai-js/web-utils')>()),
  useIsStripeActivated: () => mockStripeActivated,
}));

let mockMentorName: string | undefined = 'Classroom Assistant 1';
vi.mock('@/hooks/use-mentors/use-mentor-settings', () => ({
  useMentorSettings: () => ({ data: { mentorName: mockMentorName } }),
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }));

type BannerProps = {
  bannerText: string;
  buttonLabel: string;
  buttonHandler: () => void;
  onLoad: (banner: HTMLDivElement) => void;
  onClose: () => void;
};
type ModalProps = {
  open: boolean;
  onClose: () => void;
  pricing: { item_name: string };
  platformKey: string;
  itemId: string;
  itemType: string;
};
let lastBannerProps: BannerProps | null = null;
let lastModalProps: ModalProps | null = null;
vi.mock('@iblai/iblai-js/web-containers', () => ({
  TopBanner: (props: BannerProps) => {
    lastBannerProps = props;
    return (
      <div data-testid="top-banner">
        <span data-testid="banner-text">{props.bannerText}</span>
        <button data-testid="banner-button" onClick={props.buttonHandler}>
          {props.buttonLabel}
        </button>
      </div>
    );
  },
  PaywallModal: (props: ModalProps) => {
    lastModalProps = props;
    return props.open ? (
      <div data-testid="paywall-modal">
        <button data-testid="modal-close" onClick={props.onClose}>
          close
        </button>
      </div>
    ) : null;
  },
}));

// The SDK's own TopBanner, which the credits banner renders (imported once,
// not per test: the whole SDK bundle comes with it).
const { TopBanner: SdkTopBanner } = await vi.importActual<
  typeof import('@iblai/iblai-js/web-containers')
>('@iblai/iblai-js/web-containers');

const price = {
  id: 'price-1',
  name: 'Starter',
  amount: 10,
  currency: 'usd',
  interval: 'month',
  features: [],
};

function createStore() {
  return configureStore({
    reducer: {
      monetization: monetizationSlice.reducer,
      topBanner: topBannerReducer,
    },
  });
}

function showPaywall(
  store: ReturnType<typeof createStore>,
  {
    itemName = 'Classroom Assistant 1',
    itemId = AGENT_ID,
    prices = [price],
  }: { itemName?: string; itemId?: string; prices?: unknown[] } = {},
) {
  act(() => {
    store.dispatch(
      showMonetizationCheckoutModal({
        has_access: false,
        item_type: 'mentor',
        item_id: itemId,
        reason: 'no_subscription',
        requires_payment: true,
        pricing_available: true,
        pricing: { item_name: itemName, prices },
        subscription: null,
        paywallClosable: true,
        onClosePayload: undefined,
      }),
    );
  });
}

function wrapperFor(store: ReturnType<typeof createStore>) {
  return (
    <Provider store={store}>
      <MonetizationWrapper />
    </Provider>
  );
}

function renderWrapper(store: ReturnType<typeof createStore>) {
  return render(wrapperFor(store));
}

/** The SDK's credits banner on the page, as `SubscriptionTopBanner` renders it. */
function showCreditsBanner(store: ReturnType<typeof createStore>) {
  mockStripeActivated = true;
  const creditsBanner = document.createElement('div');
  creditsBanner.id = 'top-banner-component';
  const host = document.createElement('div');
  host.setAttribute('data-testid', 'credits-banner-host');
  host.appendChild(creditsBanner);
  document.body.appendChild(host);
  store.dispatch(setTopBannerOptions({ enabled: true }));
  return creditsBanner;
}

describe('MonetizationWrapper', () => {
  beforeEach(() => {
    mockIsPreviewMode = false;
    mockStripeActivated = false;
    mockParams = { tenantKey: 'babatunde', mentorId: AGENT_ID };
    lastBannerProps = null;
    lastModalProps = null;
    mockMentorName = 'Classroom Assistant 1';
    vi.mocked(toast.success).mockClear();
    clearMonetizationAccessCheck();
    rememberPurchaseReturn(null);
  });

  afterEach(() => {
    document.body
      .querySelectorAll('[data-slot], [data-testid="credits-banner-host"]')
      .forEach((el) => el.remove());
    document.body.removeAttribute('style');
  });

  it('renders nothing until the access check asks for the paywall', () => {
    const { container } = renderWrapper(createStore());
    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing in preview mode even when the paywall is requested', () => {
    mockIsPreviewMode = true;
    const store = createStore();
    showPaywall(store);
    const { container } = renderWrapper(store);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when the agent has no price to pay', () => {
    const store = createStore();
    showPaywall(store, { prices: [] });
    const { container } = renderWrapper(store);
    expect(container).toBeEmptyDOMElement();
  });

  it('invites the user to buy access to the agent in the banner', () => {
    const store = createStore();
    showPaywall(store);
    renderWrapper(store);

    expect(screen.getByTestId('banner-text')).toHaveTextContent(
      'Get access to start chatting with Classroom Assistant 1',
    );
    expect(screen.getByTestId('banner-button')).toHaveTextContent(
      'Purchase Now',
    );
  });

  it('falls back to a generic name when the paywall carries no item name', () => {
    const store = createStore();
    showPaywall(store, { itemName: '' });
    renderWrapper(store);
    expect(screen.getByTestId('banner-text')).toHaveTextContent(
      'Get access to start chatting with this agent',
    );
  });

  it('words the banner as a purchase in every language, the generic name included', () => {
    const expected = {
      en: ['Get access to start chatting with this agent', 'Purchase Now'],
      es: [
        'Obtén acceso para empezar a chatear con este agente',
        'Comprar ahora',
      ],
      fr: ['Accédez à cet agent pour commencer à discuter', 'Acheter'],
      zh: ['获取访问权限，即可开始与 此智能体 聊天', '立即购买'],
    };
    const catalogs = { en, es, fr, zh };

    for (const [locale, [bannerText, buttonLabel]] of Object.entries(
      expected,
    )) {
      const t = createTranslator({
        locale,
        messages: catalogs[locale as keyof typeof catalogs],
        namespace: 'monetizationWrapperIndex',
      });
      expect(
        t('bannerText', { agentName: t('agentFallbackName') }),
        locale,
      ).toBe(bannerText);
      expect(t('buttonLabel'), locale).toBe(buttonLabel);
    }
  });

  it('opens the plans for the checked agent and reopens them from the banner', () => {
    const store = createStore();
    showPaywall(store);
    renderWrapper(store);

    expect(screen.getByTestId('paywall-modal')).toBeInTheDocument();
    expect(lastModalProps).toMatchObject({
      pricing: { item_name: 'Classroom Assistant 1' },
      platformKey: 'babatunde',
      itemId: AGENT_ID,
      itemType: 'mentor',
    });

    fireEvent.click(screen.getByTestId('modal-close'));
    expect(screen.queryByTestId('paywall-modal')).not.toBeInTheDocument();
    expect(screen.getByTestId('top-banner')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('banner-button'));
    expect(screen.getByTestId('paywall-modal')).toBeInTheDocument();
  });

  it("shows nothing of the last agent's paywall on the next agent's page", () => {
    const store = createStore();
    showPaywall(store);
    mockParams = { tenantKey: 'babatunde', mentorId: 'agent-2' };

    const { container } = renderWrapper(store);

    expect(container).toBeEmptyDOMElement();
    expect(lastModalProps).toBeNull();
    expect(lastBannerProps).toBeNull();
  });

  it("opens the next agent's plans even after the last ones were closed", () => {
    const store = createStore();
    showPaywall(store);
    const { rerender } = renderWrapper(store);
    fireEvent.click(screen.getByTestId('modal-close'));

    mockParams = { tenantKey: 'babatunde', mentorId: 'agent-2' };
    rerender(wrapperFor(store));
    expect(screen.queryByTestId('top-banner')).not.toBeInTheDocument();

    showPaywall(store, { itemName: 'Writing Coach', itemId: 'agent-2' });

    expect(screen.getByTestId('paywall-modal')).toBeInTheDocument();
    expect(lastModalProps?.itemId).toBe('agent-2');
    expect(screen.getByTestId('banner-text')).toHaveTextContent(
      'Get access to start chatting with Writing Coach',
    );
  });

  it('leaves a closed dialog closed when the same agent is checked again', () => {
    const store = createStore();
    showPaywall(store);
    renderWrapper(store);
    fireEvent.click(screen.getByTestId('modal-close'));

    showPaywall(store);

    expect(screen.queryByTestId('paywall-modal')).not.toBeInTheDocument();
    expect(screen.getByTestId('top-banner')).toBeInTheDocument();
  });

  it('brings the plans back when a message is sent anyway (a 402 while denied)', () => {
    const store = createStore();
    showPaywall(store);
    renderWrapper(store);
    fireEvent.click(screen.getByTestId('modal-close'));

    let taken = false;
    act(() => {
      taken = requestMonetizationPaywall();
    });

    expect(taken).toBe(true);
    expect(screen.getByTestId('paywall-modal')).toBeInTheDocument();
  });

  it('takes a 402 the user did not cause without reopening the plans', () => {
    const store = createStore();
    showPaywall(store);
    renderWrapper(store);
    fireEvent.click(screen.getByTestId('modal-close'));

    let taken = false;
    act(() => {
      taken = requestMonetizationPaywall({ showPlans: false });
    });

    expect(taken).toBe(true);
    expect(screen.queryByTestId('paywall-modal')).not.toBeInTheDocument();
    expect(screen.getByTestId('top-banner')).toBeInTheDocument();
  });

  it('takes a 402 that comes between the check answering and the paywall showing', () => {
    const store = createStore();
    renderWrapper(store);

    let taken = false;
    act(() => {
      store.dispatch(
        showMonetizationCheckoutModal({
          has_access: false,
          item_type: 'mentor',
          item_id: AGENT_ID,
          pricing: { item_name: 'Classroom Assistant 1', prices: [price] },
          paywallClosable: true,
          onClosePayload: undefined,
        }),
      );
      // Before React renders the paywall.
      taken = requestMonetizationPaywall();
    });

    expect(taken).toBe(true);
    expect(screen.getByTestId('paywall-modal')).toBeInTheDocument();
  });

  it('takes no 402 while no paywall shows', () => {
    renderWrapper(createStore());
    expect(requestMonetizationPaywall()).toBe(false);
  });

  it("takes no 402 on another agent's page, leaving it to the credits flow", () => {
    const store = createStore();
    showPaywall(store);
    mockParams = { tenantKey: 'babatunde', mentorId: 'agent-2' };
    renderWrapper(store);

    expect(requestMonetizationPaywall()).toBe(false);
  });

  it('takes no 402 in preview mode', () => {
    mockIsPreviewMode = true;
    const store = createStore();
    showPaywall(store);
    renderWrapper(store);

    expect(requestMonetizationPaywall()).toBe(false);
  });

  it('takes no 402 once it is gone from the page', () => {
    const store = createStore();
    showPaywall(store);
    const { unmount } = renderWrapper(store);
    unmount();

    expect(requestMonetizationPaywall()).toBe(false);
  });

  it('goes away once access is granted', () => {
    const store = createStore();
    showPaywall(store);
    const { container } = renderWrapper(store);

    act(() => {
      store.dispatch(setDisplayMonetizationCheckoutModal(false));
    });

    expect(container).toBeEmptyDOMElement();
  });

  it('leaves the top of the page to the credits banner, keeping the plans', () => {
    const store = createStore();
    showCreditsBanner(store);
    showPaywall(store);
    renderWrapper(store);

    expect(screen.queryByTestId('top-banner')).not.toBeInTheDocument();
    expect(screen.getByTestId('paywall-modal')).toBeInTheDocument();
  });

  it('takes the top of the page once the credits banner is closed', async () => {
    const store = createStore();
    const creditsBanner = showCreditsBanner(store);
    showPaywall(store);
    renderWrapper(store);

    // The credits banner's close button takes it off the page.
    act(() => {
      creditsBanner.remove();
    });

    expect(await screen.findByTestId('top-banner')).toBeInTheDocument();
  });

  it('notices the credits banner closed before its paywall showed', async () => {
    const store = createStore();
    const creditsBanner = showCreditsBanner(store);
    renderWrapper(store);
    act(() => {
      creditsBanner.remove();
    });
    // Let the page notice before the paywall shows.
    await act(async () => {});

    showPaywall(store);

    expect(screen.getByTestId('top-banner')).toBeInTheDocument();
  });

  it('gives the top of the page back to the credits banner when it is next turned on', async () => {
    const store = createStore();
    const creditsBanner = showCreditsBanner(store);
    showPaywall(store);
    renderWrapper(store);
    act(() => {
      creditsBanner.remove();
    });
    const shownAfterClose = await screen.findByTestId('top-banner');

    act(() => {
      store.dispatch(setTopBannerOptions({ enabled: false }));
    });
    // A new banner: the credits banner's exit put the shell back.
    const shownAfterTurnedOff = screen.getByTestId('top-banner');
    expect(shownAfterTurnedOff).not.toBe(shownAfterClose);

    act(() => {
      showCreditsBanner(store);
    });

    await waitFor(() =>
      expect(screen.queryByTestId('top-banner')).not.toBeInTheDocument(),
    );
    expect(screen.getByTestId('paywall-modal')).toBeInTheDocument();
  });

  it('takes the top of the page when the credits banner is enabled but not on it', () => {
    mockStripeActivated = true;
    const store = createStore();
    store.dispatch(setTopBannerOptions({ enabled: true }));
    showPaywall(store);
    renderWrapper(store);

    expect(screen.getByTestId('top-banner')).toBeInTheDocument();
  });

  // The credits banner is found by the id the SDK's TopBanner gives its root.
  it("finds the credits banner by the SDK banner's own id", () => {
    render(
      <SdkTopBanner
        parentContainerSelector=".mentor-parent-container"
        bannerText="You have run out of credits"
      />,
    );

    expect(document.querySelector('#top-banner-component')).toHaveTextContent(
      'You have run out of credits',
    );
  });

  it('keeps its banner when the credits banner cannot show (billing off)', () => {
    const store = createStore();
    store.dispatch(setTopBannerOptions({ enabled: true }));
    showPaywall(store);
    renderWrapper(store);

    expect(screen.getByTestId('top-banner')).toBeInTheDocument();
  });

  it('shortens the sidebar shell by the banner height and restores it when closed', () => {
    const inset = document.createElement('div');
    inset.setAttribute('data-slot', 'sidebar-inset');
    inset.style.height = '100dvh';
    document.body.appendChild(inset);
    const store = createStore();
    showPaywall(store);
    renderWrapper(store);

    const banner = document.createElement('div');
    Object.defineProperty(banner, 'clientHeight', { value: 48 });
    lastBannerProps!.onLoad(banner);
    // A resize runs it again; the original value must survive that.
    lastBannerProps!.onLoad(banner);

    expect(inset.style.height).toBe('calc(100dvh - 48px)');
    expect(document.body.style.overflow).toBe('hidden');

    lastBannerProps!.onClose();

    expect(inset.style.height).toBe('100dvh');
    expect(document.body.style.overflow).toBe('');
  });

  describe('on the return from buying the agent', () => {
    const KEY = monetizationAccessKey('mentor', 'babatunde', AGENT_ID);
    const settle = async (verdict: 'granted' | 'denied') => {
      await act(async () => {
        settleMonetizationAccessCheck(KEY, verdict);
      });
    };

    beforeEach(() => {
      rememberPurchaseReturn(KEY);
      beginMonetizationAccessCheck(KEY);
    });

    it('says the purchase worked once the access check grants access', async () => {
      renderWrapper(createStore());
      expect(toast.success).not.toHaveBeenCalled();

      await settle('granted');

      expect(toast.success).toHaveBeenCalledTimes(1);
      expect(toast.success).toHaveBeenCalledWith(
        'You now have access to Classroom Assistant 1.',
      );
    });

    it('says so when access was granted before the page showed', async () => {
      settleMonetizationAccessCheck(KEY, 'granted');

      renderWrapper(createStore());
      await act(async () => {});

      expect(toast.success).toHaveBeenCalledTimes(1);
    });

    it('names the agent generically when its name is unknown', async () => {
      mockMentorName = '  ';
      renderWrapper(createStore());

      await settle('granted');

      expect(toast.success).toHaveBeenCalledWith(
        'You now have access to this agent.',
      );
    });

    it('says it once, in strict mode and across renders', async () => {
      const store = createStore();
      const { rerender } = render(
        <React.StrictMode>{wrapperFor(store)}</React.StrictMode>,
      );

      await settle('granted');
      rerender(<React.StrictMode>{wrapperFor(store)}</React.StrictMode>);
      await act(async () => {});

      expect(toast.success).toHaveBeenCalledTimes(1);
    });

    it('says it once when the agent name changes afterwards', async () => {
      const store = createStore();
      const { rerender } = renderWrapper(store);
      await settle('granted');

      mockMentorName = 'Classroom Assistant 2';
      rerender(wrapperFor(store));
      await act(async () => {});

      expect(toast.success).toHaveBeenCalledTimes(1);
    });

    it('says nothing once the user has left the page', async () => {
      const { unmount } = renderWrapper(createStore());
      unmount();

      await settle('granted');

      expect(toast.success).not.toHaveBeenCalled();
    });

    it('says nothing when access is denied', async () => {
      renderWrapper(createStore());

      await settle('denied');

      expect(toast.success).not.toHaveBeenCalled();
    });

    it("says nothing on another agent's page", async () => {
      mockParams = { tenantKey: 'babatunde', mentorId: 'agent-2' };
      const otherKey = monetizationAccessKey('mentor', 'babatunde', 'agent-2');
      beginMonetizationAccessCheck(otherKey);
      renderWrapper(createStore());

      await act(async () => {
        settleMonetizationAccessCheck(otherKey, 'granted');
      });

      expect(toast.success).not.toHaveBeenCalled();
    });

    it('says nothing without a return from buying it', async () => {
      rememberPurchaseReturn(null);
      renderWrapper(createStore());

      await settle('granted');

      expect(toast.success).not.toHaveBeenCalled();
    });
  });

  // A 402 waits for the access check's verdict and gives up on its own after
  // ACCESS_CHECK_WAIT_TIMEOUT_MS; the page must never give up for it, or a
  // later 402 on a paywalled agent would go to the credits flow.
  describe('while the access check is slow to answer', () => {
    const KEY = monetizationAccessKey('mentor', 'babatunde', AGENT_ID);
    const outlastTheWait = async () => {
      await act(async () => {
        vi.advanceTimersByTime(ACCESS_CHECK_WAIT_TIMEOUT_MS + 1);
      });
    };

    beforeEach(() => {
      vi.useFakeTimers();
      beginMonetizationAccessCheck(KEY);
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('leaves the check pending on an ordinary page load', async () => {
      renderWrapper(createStore());

      await outlastTheWait();

      expect(getMonetizationAccessStatus()).toBe('pending');
    });

    it('leaves the check pending on the return from buying the agent, and still says the purchase worked', async () => {
      rememberPurchaseReturn(KEY);
      renderWrapper(createStore());

      await outlastTheWait();

      expect(getMonetizationAccessStatus()).toBe('pending');
      expect(toast.success).not.toHaveBeenCalled();

      await act(async () => {
        settleMonetizationAccessCheck(KEY, 'granted');
      });

      expect(toast.success).toHaveBeenCalledTimes(1);
      expect(toast.success).toHaveBeenCalledWith(
        'You now have access to Classroom Assistant 1.',
      );
    });
  });
});
