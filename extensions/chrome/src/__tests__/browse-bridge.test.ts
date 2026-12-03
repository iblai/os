import { beforeEach, describe, expect, it, vi } from 'vitest';
import { startBrowseBridge } from '../browse-bridge';
import {
  fakePort,
  installChromeStub,
  SESSION,
  type ChromeStub,
  type FakePort,
} from './chrome.stub';

const MENTOR = 'https://os.ibl.ai';

let chromeStub: ChromeStub;
let port: FakePort;

/**
 * An `<agent-ai>` stand-in: an open shadow root holding the widget iframe, the
 * same shape `mentorIframe` looks for. jsdom gives an iframe in a shadow root no
 * contentWindow, so the source identity the bridge checks is stubbed in.
 */
function host(mentorUrl = MENTOR) {
  const element = document.createElement('agent-ai');
  element.setAttribute('mentorurl', mentorUrl);
  const root = element.attachShadow({ mode: 'open' });
  const container = document.createElement('div');
  container.id = 'ibl-chat-widget-container';
  const iframe = document.createElement('iframe');
  iframe.setAttribute('src', `${mentorUrl}/chat`);
  container.append(iframe);
  root.append(container);
  document.body.append(element);
  const contentWindow = { postMessage: vi.fn() };
  Object.defineProperty(iframe, 'contentWindow', { value: contentWindow });
  return { element, contentWindow };
}

/** Deliver a frame as if the iframe had posted it. */
const post = (data: unknown, source: unknown, origin = MENTOR) =>
  window.dispatchEvent(
    new MessageEvent('message', { data, origin, source: source as Window }),
  );

const posted = (contentWindow: { postMessage: ReturnType<typeof vi.fn> }) =>
  contentWindow.postMessage.mock.calls.map((call) => call[0]);

beforeEach(() => {
  document.body.innerHTML = '';
  localStorage.clear();
  for (const [key, value] of Object.entries(SESSION))
    localStorage.setItem(key, value);
  chromeStub = installChromeStub();
  port = fakePort();
  chromeStub.stub.runtime.connect.mockReturnValue(port);
});

describe('the handshake', () => {
  it('answers a hello from the mentor iframe', () => {
    const { element, contentWindow } = host();
    startBrowseBridge(element);
    post({ type: 'MENTOR:BROWSE_HELLO' }, contentWindow);
    expect(posted(contentWindow)).toEqual([{ type: 'MENTOR:BROWSE_READY' }]);
    // Targeted at the mentor origin, never '*'.
    expect(contentWindow.postMessage.mock.calls[0][1]).toBe(MENTOR);
  });

  it('ignores a frame from anything but the mentor iframe', () => {
    const { element, contentWindow } = host();
    startBrowseBridge(element);
    post({ type: 'MENTOR:BROWSE_HELLO' }, { postMessage: vi.fn() });
    expect(posted(contentWindow)).toEqual([]);
  });

  // The source check alone would accept an iframe that navigated elsewhere.
  it('ignores a frame whose origin is not the mentor app', () => {
    const { element, contentWindow } = host();
    startBrowseBridge(element);
    post({ type: 'MENTOR:BROWSE_HELLO' }, contentWindow, 'https://evil.test');
    expect(posted(contentWindow)).toEqual([]);
  });

  it('ignores frames it does not own', () => {
    const { element, contentWindow } = host();
    startBrowseBridge(element);
    post({ type: 'SOMETHING:ELSE' }, contentWindow);
    post(null, contentWindow);
    expect(posted(contentWindow)).toEqual([]);
    expect(chromeStub.stub.runtime.connect).not.toHaveBeenCalled();
  });
});

describe('relaying a run', () => {
  it('opens the port once, attaches the session, and never echoes it back', async () => {
    const { element, contentWindow } = host();
    startBrowseBridge(element);
    post({ type: 'MENTOR:BROWSE_RUN', goal: 'open billing' }, contentWindow);
    await vi.waitFor(() => expect(port.sent).toHaveLength(1));
    post({ type: 'MENTOR:BROWSE_RUN', goal: 'again' }, contentWindow);
    await vi.waitFor(() => expect(port.sent).toHaveLength(2));
    expect(chromeStub.stub.runtime.connect).toHaveBeenCalledTimes(1);
    expect(port.sent).toEqual([
      {
        type: 'run',
        goal: 'open billing',
        creds: { dmToken: 'dm', org: 'acme', username: 'jane' },
        tabId: 7,
        auto: false,
      },
      {
        type: 'run',
        goal: 'again',
        creds: { dmToken: 'dm', org: 'acme', username: 'jane' },
        tabId: 7,
        auto: false,
      },
    ]);
    // The token must never travel into the page.
    expect(JSON.stringify(posted(contentWindow))).not.toContain('dm');
  });

  // Approvals is the app's setting, but it decides whether the user is asked
  // before an action — so it is coerced at the trust boundary rather than
  // forwarded as whatever the frame happened to carry.
  it('relays the approvals flag, and trusts nothing but a literal true', async () => {
    const { element, contentWindow } = host();
    startBrowseBridge(element);
    post({ type: 'MENTOR:BROWSE_RUN', goal: 'one', auto: true }, contentWindow);
    await vi.waitFor(() => expect(port.sent).toHaveLength(1));
    post(
      { type: 'MENTOR:BROWSE_RUN', goal: 'two', auto: 'yes' },
      contentWindow,
    );
    await vi.waitFor(() => expect(port.sent).toHaveLength(2));
    expect(port.sent.map((m) => (m as { auto: unknown }).auto)).toEqual([
      true,
      false,
    ]);
  });

  it('refuses to run without a usable session', () => {
    localStorage.removeItem('dm_token');
    const { element, contentWindow } = host();
    startBrowseBridge(element);
    post({ type: 'MENTOR:BROWSE_RUN', goal: 'go' }, contentWindow);
    expect(chromeStub.stub.runtime.connect).not.toHaveBeenCalled();
    expect(posted(contentWindow)).toEqual([
      {
        type: 'MENTOR:BROWSE_EVENT',
        payload: {
          type: 'error',
          message: 'Your session is no longer valid. Sign in again.',
        },
      },
    ]);
  });

  it('forwards worker frames into the iframe', async () => {
    const { element, contentWindow } = host();
    startBrowseBridge(element);
    post({ type: 'MENTOR:BROWSE_RUN', goal: 'go' }, contentWindow);
    await vi.waitFor(() => expect(port.sent).toHaveLength(1));
    port.emit({ type: 'log', text: 'Click [1] button "Pay"', ok: true });
    port.emit({ type: 'done', text: 'Done.' });
    expect(posted(contentWindow)).toEqual([
      // The ack is the app's first sign the panel heard it at all.
      { type: 'MENTOR:BROWSE_EVENT', payload: { type: 'ack' } },
      {
        type: 'MENTOR:BROWSE_EVENT',
        payload: { type: 'log', text: 'Click [1] button "Pay"', ok: true },
      },
      {
        type: 'MENTOR:BROWSE_EVENT',
        payload: { type: 'done', text: 'Done.' },
      },
    ]);
  });

  it('relays stop and confirm answers, and only after a run has opened the port', async () => {
    const { element, contentWindow } = host();
    startBrowseBridge(element);
    post({ type: 'MENTOR:BROWSE_STOP' }, contentWindow);
    post({ type: 'MENTOR:BROWSE_CONFIRM', id: 0, ok: true }, contentWindow);
    expect(chromeStub.stub.runtime.connect).not.toHaveBeenCalled();
    post({ type: 'MENTOR:BROWSE_RUN', goal: 'go' }, contentWindow);
    await vi.waitFor(() => expect(port.sent).toHaveLength(1));
    post({ type: 'MENTOR:BROWSE_CONFIRM', id: 3, ok: false }, contentWindow);
    post({ type: 'MENTOR:BROWSE_STOP' }, contentWindow);
    expect(port.sent.slice(1)).toEqual([
      { type: 'confirm', id: 3, ok: false },
      { type: 'stop' },
    ]);
  });

  it('stops listening and drops the port when disposed', async () => {
    const { element, contentWindow } = host();
    const stop = startBrowseBridge(element);
    post({ type: 'MENTOR:BROWSE_RUN', goal: 'go' }, contentWindow);
    await vi.waitFor(() => expect(port.sent).toHaveLength(1));
    stop();
    expect(port.disconnect).toHaveBeenCalled();
    // Disposing is not a worker crash: no error is reported on the way out.
    const after = posted(contentWindow).length;
    post({ type: 'MENTOR:BROWSE_HELLO' }, contentWindow);
    expect(posted(contentWindow)).toHaveLength(after);
  });

  it('says nothing when the mentor URL is unusable', () => {
    const { element, contentWindow } = host('not a url');
    startBrowseBridge(element);
    post({ type: 'MENTOR:BROWSE_HELLO' }, contentWindow, 'not a url');
    expect(posted(contentWindow)).toEqual([]);
  });
});

/**
 * The panel's half of the client-tools contract. The platform agent owns the
 * loop now, so these frames are the whole of what the app asks of the worker:
 * what it can run, and one call at a time.
 */
describe('relaying the agent’s client tools', () => {
  it('asks the worker what it can run, against the active tab', async () => {
    const { element, contentWindow } = host();
    startBrowseBridge(element);

    post({ type: 'MENTOR:TOOL_LIST' }, contentWindow);

    await vi.waitFor(() => expect(port.sent).toHaveLength(1));
    expect(port.sent[0]).toEqual({ type: 'tools:list', tabId: 7 });
  });

  // The app simply offers the agent no tools; there is nothing to tell it.
  it('says nothing about tools when there is no tab to drive', async () => {
    chromeStub.stub.tabs.query.mockResolvedValue([]);
    const { element, contentWindow } = host();
    startBrowseBridge(element);

    post({ type: 'MENTOR:TOOL_LIST' }, contentWindow);

    await vi.waitFor(() =>
      expect(chromeStub.stub.tabs.query).toHaveBeenCalled(),
    );
    expect(port.sent).toEqual([]);
    expect(posted(contentWindow)).toEqual([]);
  });

  it('runs one call on the active tab, carrying its own id', async () => {
    const { element, contentWindow } = host();
    startBrowseBridge(element);

    post(
      {
        type: 'MENTOR:TOOL_RUN',
        callId: 'call_1',
        generationId: 'gen_1',
        timeoutSeconds: 120,
        postedAt: Date.now(),
        name: 'browser_click',
        arguments: { element: 2 },
        auto: true,
      },
      contentWindow,
    );

    await vi.waitFor(() => expect(port.sent).toHaveLength(1));
    expect(port.sent[0]).toMatchObject({
      type: 'tool:run',
      callId: 'call_1',
      generationId: 'gen_1',
      // The agent's own budget rides with the call, and when it started.
      timeoutSeconds: 120,
      name: 'browser_click',
      arguments: { element: 2 },
      tabId: 7,
      auto: true,
    });
    expect((port.sent[0] as { postedAt: number }).postedAt).toBeGreaterThan(0);
  });

  // Approvals decides whether the user is asked before an action, so it is
  // coerced at the trust boundary rather than forwarded as it arrived.
  it('trusts nothing but a literal true for Approvals, and defaults its arguments', async () => {
    const { element, contentWindow } = host();
    startBrowseBridge(element);

    post(
      {
        type: 'MENTOR:TOOL_RUN',
        callId: 'c',
        name: 'browser_scroll',
        auto: 'yes',
      },
      contentWindow,
    );

    await vi.waitFor(() => expect(port.sent).toHaveLength(1));
    expect(port.sent[0]).toMatchObject({ auto: false, arguments: {} });
  });

  it.each([
    ['no call id', { type: 'MENTOR:TOOL_RUN', name: 'browser_click' }],
    ['no name', { type: 'MENTOR:TOOL_RUN', callId: 'c' }],
    [
      'a call id that is not a string',
      { type: 'MENTOR:TOOL_RUN', callId: 7, name: 'x' },
    ],
  ])('drops a tool call with %s', async (_label, frame) => {
    const { element, contentWindow } = host();
    startBrowseBridge(element);

    post(frame, contentWindow);

    await vi.waitFor(() =>
      expect(chromeStub.stub.runtime.connect).not.toHaveBeenCalled(),
    );
    expect(port.sent).toEqual([]);
  });

  // The agent waits on every call it makes; an unanswered one stalls the turn
  // until its timeout, so a tab we cannot resolve is answered, not dropped.
  it('answers a call it cannot run rather than leaving the agent waiting', async () => {
    chromeStub.stub.tabs.query.mockResolvedValue([]);
    const { element, contentWindow } = host();
    startBrowseBridge(element);

    post(
      { type: 'MENTOR:TOOL_RUN', callId: 'call_9', name: 'browser_click' },
      contentWindow,
    );

    await vi.waitFor(() => expect(posted(contentWindow)).toHaveLength(1));
    expect(posted(contentWindow)[0]).toMatchObject({
      type: 'MENTOR:BROWSE_EVENT',
      payload: { type: 'tool:result', callId: 'call_9', ok: false },
    });
    expect(port.sent).toEqual([]);
  });
});

describe('recording a skill', () => {
  it('starts on the active tab and stops over the open port', async () => {
    const { element, contentWindow } = host();
    startBrowseBridge(element);

    post({ type: 'MENTOR:RECORD_START' }, contentWindow);
    await vi.waitFor(() => expect(port.sent).toHaveLength(1));
    post({ type: 'MENTOR:RECORD_STOP' }, contentWindow);

    expect(port.sent).toEqual([
      { type: 'record:start', tabId: 7 },
      { type: 'record:stop' },
    ]);
  });

  it('says why when there is no tab to watch', async () => {
    chromeStub.stub.tabs.query.mockResolvedValue([]);
    const { element, contentWindow } = host();
    startBrowseBridge(element);

    post({ type: 'MENTOR:RECORD_START' }, contentWindow);

    await vi.waitFor(() => expect(posted(contentWindow)).toHaveLength(1));
    expect(posted(contentWindow)[0]).toMatchObject({
      payload: { type: 'error' },
    });
    expect(port.sent).toEqual([]);
  });
});

describe('a run with no tab', () => {
  it('says why instead of opening a port', async () => {
    chromeStub.stub.tabs.query.mockResolvedValue([]);
    const { element, contentWindow } = host();
    startBrowseBridge(element);

    post({ type: 'MENTOR:BROWSE_RUN', goal: 'go' }, contentWindow);

    await vi.waitFor(() => expect(posted(contentWindow)).toHaveLength(1));
    expect(posted(contentWindow)[0]).toMatchObject({
      payload: { type: 'error' },
    });
    expect(chromeStub.stub.runtime.connect).not.toHaveBeenCalled();
  });
});

// The port the worker would report over is what just went away, so without
// this the app waits forever.
describe('the worker dying', () => {
  it('tells the app, since the port it would report over has gone', async () => {
    const { element, contentWindow } = host();
    startBrowseBridge(element);
    post({ type: 'MENTOR:TOOL_LIST' }, contentWindow);
    await vi.waitFor(() => expect(port.sent).toHaveLength(1));

    port.close();

    // Two frames: `worker:gone` is what says every call is lost, and the
    // `error` is what an app older than that frame shows the user. An app
    // reading the first must ignore the second, which also arrives on a live
    // port when something smaller fails.
    expect(posted(contentWindow)).toEqual([
      {
        type: 'MENTOR:BROWSE_EVENT',
        payload: {
          type: 'worker:gone',
          message:
            'The extension stopped responding, so the run ended. Try again.',
        },
      },
      {
        type: 'MENTOR:BROWSE_EVENT',
        payload: {
          type: 'error',
          message:
            'The extension stopped responding, so the run ended. Try again.',
        },
      },
    ]);
  });
});

/**
 * The panel's half of the ordering and the giving-up. The worker runs calls in
 * the order they reach it, so this side has to send them in that order; and a
 * call it gives up on must never reach the worker afterwards, which would read
 * it as a fresh call and drive the page for a turn that is over.
 */
describe('relaying several calls', () => {
  const callFrame = (callId: string, element: number) => ({
    type: 'MENTOR:TOOL_RUN',
    callId,
    generationId: 'gen_1',
    name: 'browser_click',
    arguments: { element },
    auto: true,
  });

  it('sends them in the order they arrived, not the order the tab lookups answered', async () => {
    // The first lookup is the slow one, so an unordered relay would send the
    // second call first.
    const delays = [30, 0, 0];
    chromeStub.stub.tabs.query.mockImplementation(
      async () =>
        new Promise((resolve) =>
          setTimeout(
            () =>
              resolve([{ id: 7, url: 'https://app.acme.com/', active: true }]),
            delays.shift() ?? 0,
          ),
        ),
    );
    const { element, contentWindow } = host();
    startBrowseBridge(element);

    post(callFrame('first', 1), contentWindow);
    post(callFrame('second', 2), contentWindow);
    post(callFrame('third', 3), contentWindow);

    await vi.waitFor(() => expect(port.sent).toHaveLength(3));
    expect(port.sent.map((m) => (m as { callId: string }).callId)).toEqual([
      'first',
      'second',
      'third',
    ]);
  });

  it('answers a call whose tab lookup never comes back, and never relays it later', async () => {
    vi.useFakeTimers();
    try {
      let answerLookup: (() => void) | undefined;
      chromeStub.stub.tabs.query.mockImplementation(
        async () =>
          new Promise((resolve) => {
            answerLookup = () =>
              resolve([{ id: 7, url: 'https://app.acme.com/', active: true }]);
          }),
      );
      const { element, contentWindow } = host();
      startBrowseBridge(element);

      post(callFrame('stuck', 1), contentWindow);
      await vi.advanceTimersByTimeAsync(10_000);

      // The agent is told, because nothing downstream can tell it.
      expect(posted(contentWindow)).toContainEqual({
        type: 'MENTOR:BROWSE_EVENT',
        payload: expect.objectContaining({
          type: 'tool:result',
          callId: 'stuck',
          ok: false,
        }),
      });

      // The lookup answers far too late; the worker must not see the call.
      answerLookup?.();
      await vi.advanceTimersByTimeAsync(1_000);
      expect(port.sent).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  // Its own budget, not one shared with the calls ahead of it: a shared one
  // reports the last call failed before its turn to be relayed has come.
  it('does not give up on a call before its turn to be relayed', async () => {
    vi.useFakeTimers();
    try {
      chromeStub.stub.tabs.query.mockImplementation(
        async () =>
          new Promise((resolve) =>
            setTimeout(
              () =>
                resolve([
                  { id: 7, url: 'https://app.acme.com/', active: true },
                ]),
              9_000,
            ),
          ),
      );
      const { element, contentWindow } = host();
      startBrowseBridge(element);

      for (const [i, id] of ['a', 'b', 'c'].entries())
        post(callFrame(id, i), contentWindow);

      // Three merely-slow lookups, one after another: 27s in total, each one
      // inside its own 10s budget.
      await vi.advanceTimersByTimeAsync(30_000);

      expect(port.sent).toHaveLength(3);
      expect(posted(contentWindow)).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });
});

// An extension reloaded under an open panel makes both the window lookup and
// the port throw. Nothing downstream knows about the call, so if this side
// says nothing the agent waits out its whole timeout.
describe('a relay that throws', () => {
  it('answers the agent when the tab lookup fails', async () => {
    chromeStub.stub.windows.getCurrent.mockRejectedValue(
      new Error('Extension context invalidated.'),
    );
    const { element, contentWindow } = host();
    startBrowseBridge(element);

    post(
      {
        type: 'MENTOR:TOOL_RUN',
        callId: 'call_1',
        generationId: 'gen_1',
        name: 'browser_click',
        arguments: {},
        auto: true,
      },
      contentWindow,
    );

    await vi.waitFor(() =>
      expect(posted(contentWindow)).toContainEqual({
        type: 'MENTOR:BROWSE_EVENT',
        payload: expect.objectContaining({
          type: 'tool:result',
          callId: 'call_1',
          ok: false,
        }),
      }),
    );
    expect(port.sent).toEqual([]);
  });

  it('answers the agent when the port is already gone', async () => {
    chromeStub.stub.runtime.connect.mockImplementation(() => {
      throw new Error('Attempting to use a disconnected port object');
    });
    const { element, contentWindow } = host();
    startBrowseBridge(element);

    post(
      {
        type: 'MENTOR:TOOL_RUN',
        callId: 'call_2',
        generationId: 'gen_1',
        name: 'browser_click',
        arguments: {},
        auto: true,
      },
      contentWindow,
    );

    await vi.waitFor(() =>
      expect(posted(contentWindow)).toContainEqual({
        type: 'MENTOR:BROWSE_EVENT',
        payload: expect.objectContaining({
          type: 'tool:result',
          callId: 'call_2',
          ok: false,
        }),
      }),
    );
  });
});

/**
 * Stop reaches the calls still waiting here. Each one waits on the tab lookups
 * ahead of it, so a stopped turn's calls can sit in this chain for seconds —
 * and by the time one reached the worker it would simply be the newest call it
 * had seen, with a fresh deadline and nothing to mark it as stopped.
 */
describe('Stop while calls are still being relayed', () => {
  const callFrame = (callId: string) => ({
    type: 'MENTOR:TOOL_RUN',
    callId,
    generationId: 'gen_1',
    name: 'browser_click',
    arguments: {},
    auto: true,
  });

  // Stop arrives in the same batch of frames, so neither call has reached its
  // tab lookup yet. The in-flight case is the test below.
  it('answers the ones that had not started instead of sending them on', async () => {
    const { element, contentWindow } = host();
    startBrowseBridge(element);

    post(callFrame('first'), contentWindow);
    post(callFrame('queued'), contentWindow);
    post({ type: 'MENTOR:BROWSE_STOP' }, contentWindow);

    for (const callId of ['first', 'queued'])
      await vi.waitFor(() =>
        expect(posted(contentWindow)).toContainEqual({
          type: 'MENTOR:BROWSE_EVENT',
          payload: expect.objectContaining({
            type: 'tool:result',
            callId,
            ok: false,
          }),
        }),
      );
    // Neither reached the worker: both belonged to the stopped turn.
    expect(
      port.sent.filter((m) => (m as { type: string }).type === 'tool:run'),
    ).toEqual([]);
  });

  // The one that matters: already suspended on its tab lookup when Stop
  // arrives. A guard that only runs before the await lets this one post when
  // the lookup answers, and the worker cannot catch it — by then it is simply
  // the newest call it has seen.
  it('answers one already waiting on its tab lookup', async () => {
    let answerLookup: (() => void) | undefined;
    chromeStub.stub.tabs.query.mockImplementation(
      async () =>
        new Promise((resolve) => {
          answerLookup = () =>
            resolve([{ id: 7, url: 'https://app.acme.com/', active: true }]);
        }),
    );
    const { element, contentWindow } = host();
    startBrowseBridge(element);

    post(callFrame('inflight'), contentWindow);
    // Genuinely in flight: the lookup has been asked and has not answered.
    await vi.waitFor(() => expect(answerLookup).toBeDefined());

    post({ type: 'MENTOR:BROWSE_STOP' }, contentWindow);
    answerLookup!();

    await vi.waitFor(() =>
      expect(posted(contentWindow)).toContainEqual({
        type: 'MENTOR:BROWSE_EVENT',
        payload: expect.objectContaining({
          type: 'tool:result',
          callId: 'inflight',
          ok: false,
        }),
      }),
    );
    expect(
      port.sent.filter((m) => (m as { type: string }).type === 'tool:run'),
    ).toEqual([]);
  });

  it('still relays a call made after the stop', async () => {
    const { element, contentWindow } = host();
    startBrowseBridge(element);

    post({ type: 'MENTOR:BROWSE_STOP' }, contentWindow);
    post(callFrame('next-turn'), contentWindow);

    await vi.waitFor(() =>
      expect(
        port.sent.filter((m) => (m as { type: string }).type === 'tool:run'),
      ).toHaveLength(1),
    );
  });
});

// One timer per call, left running for the rest of its budget, is invisible
// until the panel has been open a while — or until a test's leftovers fire
// inside the next one.
describe('the give-up timer', () => {
  it('is gone once the tab lookup has answered', async () => {
    vi.useFakeTimers();
    try {
      const { element, contentWindow } = host();
      startBrowseBridge(element);

      post(
        {
          type: 'MENTOR:TOOL_RUN',
          callId: 'call_1',
          generationId: 'gen_1',
          name: 'browser_click',
          arguments: {},
          auto: true,
        },
        contentWindow,
      );

      await vi.waitFor(() =>
        expect(
          port.sent.filter((m) => (m as { type: string }).type === 'tool:run'),
        ).toHaveLength(1),
      );
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});

// The run path is not reached by the current app, which sends no goal of its
// own any more — but an older one pairs with this extension, and a run started
// after Stop drives the page with nothing left to abort it: the worker's `stop`
// arrived first and found no controller, or no port at all.
describe('Stop while a run is being started', () => {
  const ACTIVE = [{ id: 7, url: 'https://app.acme.com/', active: true }];

  /** Holds the lookup open; the caller decides what it finally answers with. */
  const holdLookup = () => {
    let answer: ((tabs: unknown[]) => void) | undefined;
    chromeStub.stub.tabs.query.mockImplementation(
      async () =>
        new Promise((resolve) => {
          answer = resolve as (tabs: unknown[]) => void;
        }),
    );
    return () => answer;
  };

  it('does not start the run, and still gives the app an ending', async () => {
    const lookup = holdLookup();
    const { element, contentWindow } = host();
    startBrowseBridge(element);

    post({ type: 'MENTOR:BROWSE_RUN', goal: 'go' }, contentWindow);
    await vi.waitFor(() => expect(lookup()).toBeDefined());

    post({ type: 'MENTOR:BROWSE_STOP' }, contentWindow);
    lookup()!(ACTIVE);

    // On a session's first run no port exists yet, so the `stop` reaches no
    // worker either: without this the app would never hear anything at all.
    await vi.waitFor(() =>
      expect(posted(contentWindow)).toContainEqual({
        type: 'MENTOR:BROWSE_EVENT',
        payload: expect.objectContaining({ type: 'done' }),
      }),
    );
    expect(
      port.sent.filter((m) => (m as { type: string }).type === 'run'),
    ).toEqual([]);
  });

  // The other half: a guard written `stoppedThrough >= 0` would suppress every
  // run after the first Stop, and the test above alone would not notice.
  it('starts a run submitted after the stop', async () => {
    const { element, contentWindow } = host();
    startBrowseBridge(element);

    post({ type: 'MENTOR:BROWSE_RUN', goal: 'first' }, contentWindow);
    await vi.waitFor(() =>
      expect(
        port.sent.filter((m) => (m as { type: string }).type === 'run'),
      ).toHaveLength(1),
    );
    post({ type: 'MENTOR:BROWSE_STOP' }, contentWindow);
    post({ type: 'MENTOR:BROWSE_RUN', goal: 'second' }, contentWindow);

    await vi.waitFor(() =>
      expect(
        port.sent.filter((m) => (m as { type: string }).type === 'run'),
      ).toHaveLength(2),
    );
  });

  it('answers a stopped run whose tab went away as stopped, not as a missing tab', async () => {
    const lookup = holdLookup();
    const { element, contentWindow } = host();
    startBrowseBridge(element);

    post({ type: 'MENTOR:BROWSE_RUN', goal: 'go' }, contentWindow);
    await vi.waitFor(() => expect(lookup()).toBeDefined());

    post({ type: 'MENTOR:BROWSE_STOP' }, contentWindow);
    // The lookup itself answers with no tab — the only way to make the tab
    // genuinely absent, since the promise is already out by now.
    lookup()!([]);

    await vi.waitFor(() =>
      expect(posted(contentWindow)).toContainEqual({
        type: 'MENTOR:BROWSE_EVENT',
        payload: expect.objectContaining({ type: 'done' }),
      }),
    );
    // Checking the stop won the ordering: the other way round reports a
    // missing tab, and an `error` is how that reaches the app.
    expect(posted(contentWindow)).not.toContainEqual({
      type: 'MENTOR:BROWSE_EVENT',
      payload: expect.objectContaining({ type: 'error' }),
    });
  });
});

// The budget comes from the iframe, so it is checked here like every other
// field: a positive number or nothing, and the worker falls back.
describe('the call budget', () => {
  it.each([
    ['a figure', 90, 90],
    ['no figure', undefined, 0],
    ['a string', '90', 0],
    ['zero', 0, 0],
    ['a negative', -5, 0],
  ])('relays %s as %s', async (_label, sent, expected) => {
    const { element, contentWindow } = host();
    startBrowseBridge(element);

    post(
      {
        type: 'MENTOR:TOOL_RUN',
        callId: 'c',
        generationId: 'gen_1',
        ...(sent === undefined ? {} : { timeoutSeconds: sent }),
        name: 'browser_click',
        arguments: {},
        auto: true,
      },
      contentWindow,
    );

    await vi.waitFor(() => expect(port.sent).toHaveLength(1));
    expect(port.sent[0]).toMatchObject({ timeoutSeconds: expected });
  });
});
