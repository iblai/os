import { APICallError } from 'ai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AgentEvent } from '../agent';
import {
  enablePanelOnActionClick,
  handleBrowsePort,
  registerBrowsePort,
} from '../browse-worker';
import { createBrowserTools, type BrowserToolsContext } from '../tools';
import { fakePort, installChromeStub, type ChromeStub } from './chrome.stub';

const runAgent = vi.hoisted(() => vi.fn());
const listModels = vi.hoisted(() => vi.fn());
const contexts = vi.hoisted(() => [] as unknown[]);

vi.mock('../agent', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../agent')>()),
  buildModel: vi.fn(() => 'model'),
  listModels,
  runAgent,
}));

vi.mock('../tools', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../tools')>()),
  createBrowserTools: vi.fn((ctx: unknown) => {
    contexts.push(ctx);
    return {
      tools: {},
      snapshot: async () => ({
        url: 'https://app.acme.com/',
        title: 'Acme',
        items: [],
        text: '[1] button "Pay"',
      }),
      picture: () => null,
    };
  }),
}));

let chromeStub: ChromeStub;
const creds = { dmToken: 'dm', org: 'acme', username: 'jane' };

/**
 * Every port a test opened, closed again between tests. A run left live keeps
 * its HUD beating — a real 2s interval injecting `mountHud` into the one jsdom
 * document every test shares — so the overlay another test is waiting to see
 * gone reappears under it. Closing the port aborts the run, which stops it.
 */
const openPorts: ReturnType<typeof fakePort>[] = [];

const openPort = () => {
  const port = fakePort();
  openPorts.push(port);
  handleBrowsePort(port as unknown as chrome.runtime.Port);
  return port;
};

/** A run that never settles on its own, so the test drives what happens inside. */
const pending = () => {
  let signal: AbortSignal | null = null;
  runAgent.mockImplementation(
    (options: { signal: AbortSignal }) =>
      new Promise((resolve) => {
        signal = options.signal;
        options.signal.addEventListener('abort', () =>
          resolve({ text: '', messages: [], steps: 0, stoppedBy: null }),
        );
      }),
  );
  return () => signal;
};

const ctxOf = async (index = 0) => {
  await vi.waitFor(() => expect(contexts.length).toBeGreaterThan(index));
  return contexts[index] as BrowserToolsContext;
};

const frames = (port: ReturnType<typeof fakePort>, type: string) =>
  port.sent.filter((m) => (m as { type: string }).type === type);

afterEach(async () => {
  for (const port of openPorts.splice(0)) port.close();
  // Waited for, not given a tick: a run still reading its settings or
  // attaching the debugger reaches `startHud` after that tick and paints into
  // the next test. The abort is now seen before the HUD starts
  // (`browse-worker`), so an overlay that goes and stays gone is the signal
  // the runs have finished with the page.
  await vi.waitFor(() =>
    expect(document.querySelector('[data-ibl-agent-overlay]')).toBeNull(),
  );
  await new Promise((resolve) => setTimeout(resolve, 20));
  document
    .querySelectorAll('[data-ibl-agent-overlay]')
    .forEach((node) => node.remove());
});

beforeEach(async () => {
  chromeStub = installChromeStub();
  contexts.length = 0;
  runAgent.mockReset();
  listModels.mockReset();
  listModels.mockResolvedValue(['openai/gpt-5']);
  await chromeStub.stub.storage.local.set({
    browse: { model: 'openai/gpt-5', preference: 'anthropic/claude-sonnet-5' },
  });
});

describe('the browse port', () => {
  it('runs a goal and reports the stream and the result', async () => {
    runAgent.mockImplementation(
      async (options: { onEvent: (event: AgentEvent) => void }) => {
        options.onEvent({ type: 'text', text: 'hi' });
        return { text: 'Done.', messages: [], steps: 1, stoppedBy: null };
      },
    );
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'open billing', creds });
    await vi.waitFor(() =>
      expect(port.sent).toContainEqual({ type: 'done', text: 'Done.' }),
    );
    expect(port.sent).toContainEqual({
      type: 'event',
      event: { type: 'text', text: 'hi' },
    });
    // The goal reaches the model as a user turn carrying the page snapshot.
    const { messages } = runAgent.mock.calls[0][0];
    expect(messages.at(-1).role).toBe('user');
    expect(messages.at(-1).content).toContain('open billing');
    expect(messages.at(-1).content).toContain('[1] button "Pay"');
  });

  // A 402 and a 401 are the two the user can act on; everything else keeps the
  // provider's wording, wrapped so it reads as a sentence.
  it('gives credits and session errors their own wording', async () => {
    runAgent.mockImplementation(
      async (options: { onEvent: (event: AgentEvent) => void }) => {
        options.onEvent({ type: 'error', message: 'nope', statusCode: 402 });
        options.onEvent({ type: 'error', message: 'nope', statusCode: 401 });
        options.onEvent({ type: 'error', message: 'kaboom' });
        return { text: '', messages: [], steps: 0, stoppedBy: null };
      },
    );
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    await vi.waitFor(() => expect(frames(port, 'done')).toHaveLength(1));
    expect(frames(port, 'error')).toEqual([
      {
        type: 'error',
        message: 'Not enough credits on this platform.',
      },
      {
        type: 'error',
        message: 'Your session is no longer valid. Sign in again.',
      },
      { type: 'error', message: 'Something went wrong: kaboom' },
    ]);
  });

  it('hands the tools a signal that ends with the run', async () => {
    let finishRun!: () => void;
    runAgent.mockImplementation(
      () =>
        new Promise((resolve) => {
          finishRun = () =>
            resolve({ text: 'ok', messages: [], steps: 1, stoppedBy: null });
        }),
    );
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    const ctx = await ctxOf();
    await vi.waitFor(() => expect(runAgent).toHaveBeenCalled());
    expect(ctx.signal?.aborted).toBe(false);
    finishRun();
    await vi.waitFor(() => expect(frames(port, 'done')).toHaveLength(1));
    await vi.waitFor(() => expect(ctx.signal?.aborted).toBe(true));
  });

  it('says when the time limit ended the run, and nothing otherwise', async () => {
    const finish = (stoppedBy: 'time' | null) =>
      runAgent.mockResolvedValue({
        text: 'ok',
        messages: [],
        steps: 1,
        stoppedBy,
      });
    for (const [stoppedBy, note] of [
      [
        'time',
        'I stopped here: that’s as long as I work in one go. Send “continue” and I’ll pick up where I left off, as long as this panel stays open.',
      ],
      [null, undefined],
    ] as const) {
      finish(stoppedBy);
      const port = openPort();
      port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
      await vi.waitFor(() => expect(frames(port, 'done')).toHaveLength(1));
      expect(frames(port, 'done')[0]).toEqual({
        type: 'done',
        text: 'ok',
        note,
      });
    }
  });

  it('refuses a second run while one is in flight', async () => {
    pending();
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'one', creds });
    await vi.waitFor(() => expect(runAgent).toHaveBeenCalled());
    port.emit({ type: 'run', tabId: 7, goal: 'two', creds });
    await vi.waitFor(() =>
      expect(port.sent).toContainEqual({
        type: 'error',
        message: 'A run is already in progress.',
      }),
    );
    expect(runAgent).toHaveBeenCalledTimes(1);
  });

  it('aborts the run on stop', async () => {
    const signal = pending();
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    await vi.waitFor(() => expect(signal()).not.toBeNull());
    port.emit({ type: 'stop' });
    expect(signal()!.aborted).toBe(true);
  });

  // Closing the panel drops the port; a run that kept going would hold the
  // worker alive with nobody watching it.
  it('aborts the run when the port disconnects', async () => {
    const signal = pending();
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    await vi.waitFor(() => expect(signal()).not.toBeNull());
    port.close();
    expect(signal()!.aborted).toBe(true);
  });

  it('round-trips a confirmation through the panel', async () => {
    pending();
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    const ctx = await ctxOf();

    const allowed = ctx.confirm('Click [1] button "Pay" on "Acme"');
    await vi.waitFor(() => expect(frames(port, 'confirm')).toHaveLength(1));
    const asked = frames(port, 'confirm')[0] as {
      id: number;
      description: string;
    };
    expect(asked.description).toBe('Click [1] button "Pay" on "Acme"');
    port.emit({ type: 'confirm', id: asked.id, ok: true });
    await expect(allowed).resolves.toBe(true);

    const denied = ctx.confirm('Click [1] button "Delete" on "Acme"');
    await vi.waitFor(() => expect(frames(port, 'confirm')).toHaveLength(2));
    const second = frames(port, 'confirm')[1] as { id: number };
    expect(second.id).not.toBe(asked.id);
    port.emit({ type: 'confirm', id: second.id, ok: false });
    await expect(denied).resolves.toBe(false);
  });

  // Approvals = Automatic. The gate the user is escaping fires on ANY form
  // submission, so a plain search prompted; auto answers without a card while
  // the action itself is still logged.
  it('never raises a card when the run is automatic', async () => {
    pending();
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds, auto: true });
    const ctx = await ctxOf();

    await expect(ctx.confirm('Click [1] button "Pay" on "Acme"')).resolves.toBe(
      true,
    );
    expect(frames(port, 'confirm')).toHaveLength(0);
  });

  // A frame from an older panel carries no flag at all, and the safe reading of
  // a missing answer is "ask".
  it('asks when the run frame says nothing about approvals', async () => {
    pending();
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    const ctx = await ctxOf();

    void ctx.confirm('Click [1] button "Pay" on "Acme"');
    await vi.waitFor(() => expect(frames(port, 'confirm')).toHaveLength(1));
  });

  // The agent used to have to guess which language to answer in.
  it('tells the model the browser language', async () => {
    runAgent.mockResolvedValue({
      text: 'ok',
      messages: [],
      steps: 1,
      stoppedBy: null,
    });
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds, auto: true });
    await vi.waitFor(() => expect(runAgent).toHaveBeenCalled());
    expect(runAgent.mock.calls[0][0].language).toBe('en-GB');
  });

  it('declines anything still awaiting an answer when the port drops', async () => {
    pending();
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    const ctx = await ctxOf();
    const answer = ctx.confirm('Click [1] button "Pay" on "Acme"');
    port.close();
    await expect(answer).resolves.toBe(false);
  });

  // A call the SDK refused is a row in the action list, where the user can
  // see it; it never ends the turn.
  it('files a refused call as a row, and keeps the run going', async () => {
    runAgent.mockImplementation(
      async (options: { onEvent: (event: AgentEvent) => void }) => {
        options.onEvent({ type: 'tool-error', toolName: 'click' });
        return { text: 'Done.', messages: [], steps: 2, stoppedBy: null };
      },
    );
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    await vi.waitFor(() => expect(frames(port, 'done')).toHaveLength(1));
    expect(frames(port, 'log')).toEqual([
      { type: 'log', text: 'Read page app.acme.com', ok: true },
      { type: 'log', text: 'Click — Didn’t work.', ok: false },
    ]);
    expect(frames(port, 'error')).toEqual([]);
  });

  it('captures pictures only for a model that reads them', async () => {
    pending();
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    expect((await ctxOf()).withPicture).toBe(true);
    await vi.waitFor(() => expect(runAgent).toHaveBeenCalled());
    expect(runAgent.mock.calls[0][0].picture).toEqual(expect.any(Function));
    expect(runAgent.mock.calls[0][0].positions).toBe(true);

    listModels.mockResolvedValue(['iblai/iblai-pro']);
    await chromeStub.stub.storage.local.set({ browse: { model: '' } });
    const second = openPort();
    second.emit({ type: 'run', tabId: 8, goal: 'go', creds });
    expect((await ctxOf(1)).withPicture).toBe(false);
    await vi.waitFor(() => expect(runAgent).toHaveBeenCalledTimes(2));
    expect(runAgent.mock.calls[1][0].positions).toBe(false);
  });

  it('sends the action log as text, already localized', async () => {
    pending();
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    const ctx = await ctxOf();
    ctx.log({ tool: 'click', target: '[1] button "Pay"', ok: true });
    expect(port.sent).toContainEqual({
      type: 'log',
      text: 'Click [1] button "Pay"',
      ok: true,
    });
  });

  // Reading the page and then waiting for the first token is the longest stretch
  // of a run with nothing on screen, and it used to send nothing at all.
  it('reports reading the page before it calls the model', async () => {
    let atModelCall: unknown[] = [];
    const port = openPort();
    runAgent.mockImplementation(async () => {
      atModelCall = [...port.sent];
      return { text: 'ok', messages: [], steps: 1, stoppedBy: null };
    });
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    await vi.waitFor(() => expect(frames(port, 'done')).toHaveLength(1));
    expect(atModelCall).toEqual([
      { type: 'log', text: 'Read page app.acme.com', ok: true },
    ]);
  });

  // The cache is written once and never expires, so a changed preference reaches
  // an install that has already run only through this check — without it, every
  // existing install keeps whatever model it first picked.
  it('re-picks when the cached model predates the current preference', async () => {
    await chromeStub.stub.storage.local.set({
      browse: { model: 'openai/gpt-5' },
    });
    listModels.mockResolvedValueOnce(['openai/gpt-5', 'iblai/iblai-pro']);
    runAgent.mockResolvedValue({
      text: 'ok',
      messages: [],
      steps: 1,
      stoppedBy: null,
    });
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds, auto: true });
    await vi.waitFor(() => expect(runAgent).toHaveBeenCalled());

    expect(listModels).toHaveBeenCalled();
    const stored = await chromeStub.stub.storage.local.get('browse');
    expect(stored.browse).toEqual({
      model: 'openai/gpt-5',
      preference: 'anthropic/claude-sonnet-5',
      unusable: [],
    });
  });

  it('spends no request on the model list when the cache still matches', async () => {
    runAgent.mockResolvedValue({
      text: 'ok',
      messages: [],
      steps: 1,
      stoppedBy: null,
    });
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds, auto: true });
    await vi.waitFor(() => expect(runAgent).toHaveBeenCalled());

    expect(listModels).not.toHaveBeenCalled();
  });

  it('picks and stores a model when none is set', async () => {
    await chromeStub.stub.storage.local.set({ browse: { model: '' } });
    listModels.mockResolvedValueOnce([
      'openai/gpt-5',
      'anthropic/claude-opus-5',
    ]);
    runAgent.mockResolvedValue({
      text: '',
      messages: [],
      steps: 0,
      stoppedBy: null,
    });
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    await vi.waitFor(() => expect(frames(port, 'done')).toHaveLength(1));
    expect((chromeStub.store.browse as { model: string }).model).toBe(
      'anthropic/claude-opus-5',
    );
  });

  it('reports a model-list failure instead of running', async () => {
    await chromeStub.stub.storage.local.set({ browse: { model: '' } });
    listModels.mockRejectedValueOnce(new Error('Model list failed. nope'));
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    await vi.waitFor(() =>
      expect(port.sent).toContainEqual({
        type: 'error',
        message: 'Something went wrong: Model list failed. nope',
      }),
    );
    expect(runAgent).not.toHaveBeenCalled();
  });

  it('reports an empty model list as no models', async () => {
    await chromeStub.stub.storage.local.set({ browse: { model: '' } });
    listModels.mockResolvedValueOnce([]);
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    await vi.waitFor(() =>
      expect(port.sent).toContainEqual({
        type: 'error',
        message: 'No models are available on this platform.',
      }),
    );
    expect(runAgent).not.toHaveBeenCalled();
  });

  // The panel picks the tab, but the user can switch before the run starts, so
  // the worker re-checks — and names the page, or the refusal reads as a bug.
  it('refuses a tab the extension cannot inject into, naming it', async () => {
    chromeStub.stub.tabs.get.mockResolvedValueOnce({
      id: 7,
      url: 'chrome://extensions/',
      status: 'complete',
    });
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    await vi.waitFor(() => expect(frames(port, 'error')).toHaveLength(1));
    expect((frames(port, 'error')[0] as { message: string }).message).toContain(
      'chrome://extensions/',
    );
    expect(runAgent).not.toHaveBeenCalled();
  });

  it('refuses a tab that has gone away', async () => {
    chromeStub.stub.tabs.get.mockRejectedValueOnce(new Error('No tab with id'));
    const port = openPort();
    port.emit({ type: 'run', tabId: 99, goal: 'go', creds });
    await vi.waitFor(() => expect(frames(port, 'error')).toHaveLength(1));
    expect(runAgent).not.toHaveBeenCalled();
  });

  it('drives the tab the panel chose, not whichever window was focused last', async () => {
    runAgent.mockResolvedValue({
      text: '',
      messages: [],
      steps: 0,
      stoppedBy: null,
    });
    const port = openPort();
    port.emit({ type: 'run', tabId: 42, goal: 'go', creds });
    await vi.waitFor(() => expect(frames(port, 'done')).toHaveLength(1));
    expect(chromeStub.stub.tabs.get).toHaveBeenCalledWith(42);
    expect(chromeStub.stub.tabs.query).not.toHaveBeenCalled();
  });
});

describe('tools the platform agent calls', () => {
  const withTools = (tools: Record<string, unknown>) => {
    vi.mocked(createBrowserTools).mockReturnValueOnce({
      tools,
      snapshot: async () => ({ url: '', title: '', items: [], text: '' }),
      picture: () => null,
    } as unknown as ReturnType<typeof createBrowserTools>);
  };

  const callTool = (port: ReturnType<typeof openPort>, name: string) =>
    port.emit({
      type: 'tool:run',
      callId: 'call_1',
      name,
      arguments: { element: 2 },
      tabId: 7,
      auto: true,
    });

  it('runs the named tool and answers with what it returned', async () => {
    const execute = vi.fn(async () => ({ ok: true }));
    withTools({ click: { execute } });
    const port = openPort();

    callTool(port, 'browser_click');
    await vi.waitFor(() =>
      expect(port.sent).toContainEqual({
        type: 'tool:result',
        callId: 'call_1',
        ok: true,
        output: '{"ok":true}',
      }),
    );
    expect(execute).toHaveBeenCalledWith(
      { element: 2 },
      expect.objectContaining({ toolCallId: 'call_1' }),
    );
  });

  // An unanswered call stalls the turn until the agent's timeout, so every
  // failure still gets a result — with the reason, so the agent can move on.
  it('answers a name it cannot run rather than going quiet', async () => {
    withTools({ click: { execute: vi.fn() } });
    const port = openPort();

    callTool(port, 'browser_fly');
    await vi.waitFor(() => {
      const [result] = port.sent.filter(
        (m) => (m as { type: string }).type === 'tool:result',
      ) as { ok: boolean; output: string }[];
      expect(result).toMatchObject({ ok: false });
      expect(result!.output).toContain('browser_fly');
    });
  });

  // The definitions come from the same tool set a call runs against, so a
  // published schema cannot drift from the tool behind it.
  it('publishes what it can run, built from the tools themselves', async () => {
    withTools({
      click: {
        description: 'Click an element on the page.',
        inputSchema: {
          type: 'object',
          properties: { element: { type: 'number' } },
        },
      },
    });
    const port = openPort();

    port.emit({ type: 'tools:list', tabId: 7 });

    await vi.waitFor(() => {
      const [frame] = port.sent.filter(
        (m) => (m as { type: string }).type === 'tools',
      ) as { definitions: { function: { name: string } }[] }[];
      expect(frame!.definitions.map((d) => d.function.name)).toEqual([
        'browser_click',
      ]);
    });
  });

  // Each action is reported as it happens, the same as in a local run — the
  // only difference is who decided to call it.
  // Each action is reported as it happens, the same as in a local run — the
  // only difference is who decided to call it.
  it('reports the action as it happens, like a local run', async () => {
    let log:
      | ((entry: { tool: string; target: string; ok: boolean }) => void)
      | undefined;
    vi.mocked(createBrowserTools).mockImplementationOnce((options) => {
      log = options.log;
      return {
        tools: { click: { execute: vi.fn(async () => 'clicked') } },
        snapshot: async () => ({ url: '', title: '', items: [], text: '' }),
        picture: () => null,
      } as unknown as ReturnType<typeof createBrowserTools>;
    });
    const port = openPort();

    callTool(port, 'browser_click');
    await vi.waitFor(() => expect(log).toBeDefined());
    log!({ tool: 'click', target: '[2] button "Pay"', ok: true });

    expect(port.sent).toContainEqual(
      expect.objectContaining({ type: 'log', ok: true }),
    );
  });

  it('answers with the reason when the tool itself throws', async () => {
    withTools({
      click: {
        execute: vi.fn(async () => {
          throw new Error('The page went away');
        }),
      },
    });
    const port = openPort();

    callTool(port, 'browser_click');
    await vi.waitFor(() => {
      const [result] = port.sent.filter(
        (m) => (m as { type: string }).type === 'tool:result',
      ) as { ok: boolean; output: string }[];
      expect(result).toMatchObject({ ok: false });
      expect(result!.output).toContain('The page went away');
    });
  });
});

describe('worker wiring', () => {
  it('only accepts the browse port', () => {
    registerBrowsePort();
    const listener = [...chromeStub.connected][0] as (port: unknown) => void;
    const other = fakePort('something-else');
    listener(other);
    expect(other.onMessage.addListener).not.toHaveBeenCalled();
    const browse = fakePort();
    listener(browse);
    expect(browse.onMessage.addListener).toHaveBeenCalled();
  });

  it('binds the toolbar icon to the panel, and tolerates the API being absent', () => {
    enablePanelOnActionClick();
    expect(chromeStub.stub.sidePanel.setPanelBehavior).toHaveBeenCalledWith({
      openPanelOnActionClick: true,
    });
    (globalThis as { chrome: { sidePanel?: unknown } }).chrome.sidePanel =
      undefined;
    expect(() => enablePanelOnActionClick()).not.toThrow();
  });
});

describe('real clicks', () => {
  const done = () =>
    runAgent.mockResolvedValue({
      text: 'ok',
      messages: [],
      steps: 1,
      stoppedBy: null,
    });

  it('attaches the debugger for the run and detaches when it ends', async () => {
    done();
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    await vi.waitFor(() => expect(frames(port, 'done')).toHaveLength(1));
    expect(chromeStub.stub.debugger.attach).toHaveBeenCalledWith(
      { tabId: 7 },
      '1.3',
    );
    expect(
      chromeStub.stub.debugger.attach.mock.invocationCallOrder[0],
    ).toBeLessThan(runAgent.mock.invocationCallOrder[0]);
    expect(chromeStub.stub.debugger.detach).toHaveBeenCalledWith({ tabId: 7 });
    expect((await ctxOf()).real).toBeDefined();
    // Our own detach must not read as the user's.
    expect(chromeStub.detached.size).toBe(0);
  });

  it('refuses to start when another debugger holds the tab', async () => {
    done();
    chromeStub.stub.debugger.attach.mockRejectedValueOnce(
      new Error('Another debugger is already attached to the tab'),
    );
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    await vi.waitFor(() => expect(frames(port, 'error')).toHaveLength(1));
    expect(frames(port, 'error')[0]).toEqual({
      type: 'error',
      message:
        'Real clicks can’t start while the developer tools are open on this tab. Close them and try again.',
    });
    expect(runAgent).not.toHaveBeenCalled();
    expect(frames(port, 'done')).toEqual([]);
  });

  // Chrome's bar closed, or DevTools opened: the run ends saying so, never
  // quietly on scripted clicks.
  it('ends the run when the debugger goes away mid-run', async () => {
    const signal = pending();
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    await vi.waitFor(() => expect(signal()).not.toBeNull());
    for (const listener of [...chromeStub.detached]) listener({ tabId: 7 });
    expect(signal()!.aborted).toBe(true);
    await vi.waitFor(() => expect(frames(port, 'error')).toHaveLength(1));
    expect(frames(port, 'error')[0]).toEqual({
      type: 'error',
      message:
        'Real clicks were stopped from the bar on the tab or by the developer tools, so the run ended. Try again.',
    });
    expect(frames(port, 'done')).toEqual([]);
    expect(chromeStub.stub.debugger.detach).toHaveBeenCalledTimes(1);
  });

  it('ignores another tab losing its debugger', async () => {
    const signal = pending();
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    await vi.waitFor(() => expect(signal()).not.toBeNull());
    for (const listener of [...chromeStub.detached]) listener({ tabId: 9 });
    expect(signal()!.aborted).toBe(false);
  });
});

describe('the overlay on the driven tab', () => {
  const done = () =>
    runAgent.mockResolvedValue({
      text: 'ok',
      messages: [],
      steps: 1,
      stoppedBy: null,
    });

  const overlay = () =>
    document.querySelector('[data-ibl-agent-overlay]') as HTMLElement | null;

  const stopFromPage = (tabId: number) => {
    for (const listener of [...chromeStub.messaged])
      listener(
        { type: 'MENTOR:HUD_STOP' },
        { id: 'ibl-extension', tab: { id: tabId } },
        () => {},
      );
  };

  it('goes up for the run and is handed to the tools', async () => {
    done();
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    await vi.waitFor(() => expect(frames(port, 'done')).toHaveLength(1));
    expect((await ctxOf()).hud).toBeDefined();
    // Down again however the run ended: an overlay left behind tells the user
    // their page is still being driven when it is not. Awaited, because the
    // `done` frame goes out before `finally` gets to `hud.stop()`.
    await vi.waitFor(() => expect(overlay()).toBeNull(), { timeout: 5_000 });
    // The call, not the resulting state: `grouped.has(7)` is false before the
    // tab is ever grouped too, so waiting for it proves nothing. Reliable
    // here because the run ends through `hud.stop()`, which awaits the unmark.
    await vi.waitFor(
      () => expect(chromeStub.stub.tabs.ungroup).toHaveBeenCalledWith([7]),
      {
        timeout: 5_000,
      },
    );
  });

  it('comes down when the run fails too', async () => {
    runAgent.mockRejectedValue(new Error('the model fell over'));
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    await vi.waitFor(() => expect(frames(port, 'error')).toHaveLength(1));
    await vi.waitFor(() => expect(overlay()).toBeNull(), { timeout: 5_000 });
    // The call, not the resulting state: `grouped.has(7)` is false before the
    // tab is ever grouped too, so waiting for it proves nothing. Reliable
    // here because the run ends through `hud.stop()`, which awaits the unmark.
    await vi.waitFor(
      () => expect(chromeStub.stub.tabs.ungroup).toHaveBeenCalledWith([7]),
      {
        timeout: 5_000,
      },
    );
  });

  // The budget is on the test, not only on the waits inside it: a `waitFor`
  // given longer than the suite's own 15s is cut off by it first, and reports
  // a bare timeout instead of the assertion.
  it(
    'comes down when the panel closes mid-run',
    { timeout: 40_000 },
    async () => {
      const signalOf = pending();
      const port = openPort();
      port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
      await vi.waitFor(() => expect(signalOf()).not.toBeNull());
      port.close();
      await vi.waitFor(() => expect(overlay()).toBeNull(), { timeout: 5_000 });
      // Either order calls it: `hud.stop()` sets `stopped` before it awaits
      // anything, so a `markTab` still in flight unmarks itself when it lands.
      // Generous, because that second path is not waited on by anything.
      await vi.waitFor(
        () => expect(chromeStub.stub.tabs.ungroup).toHaveBeenCalledWith([7]),
        { timeout: 20_000 },
      );
    },
  );

  it('ends the run when Stop is pressed on the page', async () => {
    const signalOf = pending();
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    await vi.waitFor(() => expect(signalOf()).not.toBeNull());
    stopFromPage(7);
    await vi.waitFor(() => expect(signalOf()?.aborted).toBe(true));
    await vi.waitFor(() => expect(overlay()).toBeNull(), { timeout: 5_000 });
  });

  it('ignores a Stop from a tab this run is not driving', async () => {
    const signalOf = pending();
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    await vi.waitFor(() => expect(signalOf()).not.toBeNull());
    // An overlay another run left on another tab must not end this one.
    stopFromPage(8);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(signalOf()?.aborted).toBe(false);
    port.close();
  });

  it('ignores a Stop once the panel has gone', async () => {
    done();
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    await vi.waitFor(() => expect(frames(port, 'done')).toHaveLength(1));
    port.close();
    // The listener is dropped with the port; nothing is left listening for a
    // message the worker can no longer act on.
    expect(chromeStub.messaged.size).toBe(0);
  });

  it('refuses a Stop that did not come from the extension', async () => {
    const signalOf = pending();
    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });
    await vi.waitFor(() => expect(signalOf()).not.toBeNull());
    for (const listener of [...chromeStub.messaged])
      listener(
        { type: 'MENTOR:HUD_STOP' },
        { id: 'somebody-else', tab: { id: 7 } },
        () => {},
      );
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(signalOf()?.aborted).toBe(false);
    port.close();
  });
});

describe('a model the organization has no key for', () => {
  /** What the platform answers for a provider it was never given a key for. */
  const noKey = () =>
    new APICallError({
      message: 'Missing credential value for tenant: acme for azure_openai',
      url: 'https://asgi.data.iblai.app/v1/chat/completions',
      requestBodyValues: {},
      statusCode: 400,
    });

  const sent = (port: ReturnType<typeof fakePort>, type: string) =>
    port.sent.filter((m) => (m as { type: string }).type === type);

  beforeEach(async () => {
    runAgent.mockReset();
    listModels.mockReset();
    // The file's own seed caches a usable model; these tests are about what
    // happens when the pick comes from the platform's list instead.
    await chromeStub.stub.storage.local.set({
      browse: { model: '', preference: '', unusable: [] },
    });
  });

  it('moves to the next model and finishes the run', async () => {
    listModels.mockResolvedValue(['azure/gpt-4o', 'together/llama-4']);
    runAgent.mockRejectedValueOnce(noKey()).mockResolvedValueOnce({
      text: 'done',
      messages: [],
      steps: 1,
      stoppedBy: null,
    });

    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds, auto: true });
    await vi.waitFor(() => expect(sent(port, 'done')).toHaveLength(1));

    expect(runAgent).toHaveBeenCalledTimes(2);
    // The dead model is remembered, so the next run does not pay for it again.
    const stored = await chromeStub.stub.storage.local.get('browse');
    expect(stored.browse).toMatchObject({
      model: 'together/llama-4',
      unusable: ['azure/gpt-4o'],
    });
  });

  it('never shows the platform’s wording for it', async () => {
    listModels.mockResolvedValue(['azure/gpt-4o', 'together/llama-4']);
    runAgent.mockRejectedValueOnce(noKey()).mockResolvedValueOnce({
      text: 'done',
      messages: [],
      steps: 1,
      stoppedBy: null,
    });

    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds, auto: true });
    await vi.waitFor(() => expect(sent(port, 'done')).toHaveLength(1));

    // "Missing credential value for tenant" is backend English for someone who
    // has never coded, and the run recovered anyway: there is nothing to say.
    expect(sent(port, 'error')).toEqual([]);
  });

  it('says one plain sentence when nothing else is set up', async () => {
    listModels.mockResolvedValue(['azure/gpt-4o']);
    runAgent.mockRejectedValue(noKey());

    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds, auto: true });
    await vi.waitFor(() => expect(sent(port, 'error')).toHaveLength(1));

    const [error] = sent(port, 'error') as { message: string }[];
    expect(error.message).toContain('set up with a key');
    expect(error.message).not.toContain('tenant');
    expect(runAgent).toHaveBeenCalledTimes(1);
  });

  it('skips what already failed when the next run picks', async () => {
    await chromeStub.stub.storage.local.set({
      browse: {
        model: 'azure/gpt-4o',
        preference: 'anthropic/claude-sonnet-5',
        unusable: ['azure/gpt-4o'],
      },
    });
    listModels.mockResolvedValue(['azure/gpt-4o', 'together/llama-4']);
    runAgent.mockResolvedValue({
      text: 'done',
      messages: [],
      steps: 1,
      stoppedBy: null,
    });

    const port = openPort();
    port.emit({ type: 'run', tabId: 7, goal: 'go', creds, auto: true });
    await vi.waitFor(() => expect(runAgent).toHaveBeenCalled());

    // The cache named a model this organization cannot call: it is not a choice.
    const stored = await chromeStub.stub.storage.local.get('browse');
    expect(stored.browse).toMatchObject({ model: 'together/llama-4' });
  });
});

describe('recording what a person does', () => {
  const step = (over: Record<string, unknown> = {}) => ({
    kind: 'click',
    role: 'button',
    name: 'Export',
    secret: false,
    url: 'https://app.acme.com/',
    ...over,
  });

  /** What the injected watcher sends, as Chrome delivers it to the worker. */
  const fromPage = (tabId: number, body: Record<string, unknown>) => {
    for (const listener of [...chromeStub.messaged])
      listener(body, { id: 'ibl-extension', tab: { id: tabId } }, () => {});
  };

  const sent = (port: ReturnType<typeof fakePort>, type: string) =>
    port.sent.filter((m) => (m as { type: string }).type === type);

  it('watches every frame of the tab it was asked for', async () => {
    const port = openPort();
    port.emit({ type: 'record:start', tabId: 7 });

    await vi.waitFor(() =>
      expect(
        chromeStub.stub.scripting.executeScript.mock.calls.some(
          ([call]) =>
            (call as { func?: { name?: string } }).func?.name === 'watchPage' &&
            (call as { target?: { allFrames?: boolean } }).target?.allFrames,
        ),
      ).toBe(true),
    );
  });

  it('counts the steps it catches, and hands them over on stop', async () => {
    const port = openPort();
    port.emit({ type: 'record:start', tabId: 7 });
    await vi.waitFor(() => expect(sent(port, 'recording')).not.toHaveLength(0));

    fromPage(7, { type: 'MENTOR:RECORDER_STEP', step: step() });
    await vi.waitFor(() =>
      expect((sent(port, 'recording').at(-1) as { steps: number }).steps).toBe(
        1,
      ),
    );

    port.emit({ type: 'record:stop' });
    await vi.waitFor(() => expect(sent(port, 'recorded')).toHaveLength(1));
    expect(
      (sent(port, 'recorded')[0] as { steps: unknown[] }).steps,
    ).toHaveLength(1);
  });

  it('ignores a page that is not the one being recorded', async () => {
    const port = openPort();
    port.emit({ type: 'record:start', tabId: 7 });
    await vi.waitFor(() => expect(sent(port, 'recording')).not.toHaveLength(0));

    fromPage(99, { type: 'MENTOR:RECORDER_STEP', step: step() });
    port.emit({ type: 'record:stop' });

    // Another tab's watcher must not write into this recording.
    await vi.waitFor(() => expect(sent(port, 'recorded')).toHaveLength(1));
    expect(
      (sent(port, 'recorded')[0] as { steps: unknown[] }).steps,
    ).toHaveLength(0);
  });

  it('refuses a page it cannot watch, rather than recording nothing', async () => {
    chromeStub.stub.tabs.get.mockResolvedValue({
      id: 7,
      url: 'chrome://extensions',
      status: 'complete',
      windowId: 1,
    });
    const port = openPort();
    port.emit({ type: 'record:start', tabId: 7 });

    await vi.waitFor(() => expect(sent(port, 'error')).toHaveLength(1));
    expect(sent(port, 'recording')).toHaveLength(0);
  });

  it('says nothing when stop arrives with no recording', async () => {
    const port = openPort();
    port.emit({ type: 'record:stop' });

    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(sent(port, 'recorded')).toHaveLength(0);
  });
});

// The agent can call several tools in one step. Each call builds its own tool
// set, so their own queues are separate — the page would be acted on by two at
// once without a queue above them.
describe('two tool calls the agent made together', () => {
  it('runs them against the page one at a time, in order', async () => {
    const order: string[] = [];
    const release: Array<() => void> = [];
    vi.mocked(createBrowserTools).mockImplementation(
      () =>
        ({
          tools: {
            click: {
              execute: async (args: { element: number }) => {
                order.push(`start ${args.element}`);
                await new Promise<void>((resolve) => release.push(resolve));
                order.push(`end ${args.element}`);
                return 'clicked';
              },
            },
          },
          snapshot: async () => ({ url: '', title: '', items: [], text: '' }),
          picture: () => null,
        }) as unknown as ReturnType<typeof createBrowserTools>,
    );
    const port = openPort();

    const call = (callId: string, element: number) =>
      port.emit({
        type: 'tool:run',
        callId,
        name: 'browser_click',
        arguments: { element },
        tabId: 7,
        auto: true,
      });
    call('call_1', 1);
    call('call_2', 2);

    await vi.waitFor(() => expect(order).toEqual(['start 1']));
    // The second has not touched the page while the first is still running.
    release[0]!();
    await vi.waitFor(() =>
      expect(order).toEqual(['start 1', 'end 1', 'start 2']),
    );
    release[1]!();
    await vi.waitFor(() =>
      expect(order).toEqual(['start 1', 'end 1', 'start 2', 'end 2']),
    );
  });
});

/**
 * A call that cannot settle must not take the session with it. With Ask Me a
 * confirmation nobody answers used to hold every later call behind it, which
 * is worse than the one stranded call the queue replaced.
 */
describe('a call that cannot settle', () => {
  /** A tool set whose calls settle only when the test says so. */
  const releasable = () => {
    const ran: number[] = [];
    const release: Array<() => void> = [];
    vi.mocked(createBrowserTools).mockImplementation(
      () =>
        ({
          tools: {
            click: {
              execute: async (args: { element: number }) => {
                ran.push(args.element);
                await new Promise<void>((resolve) => release.push(resolve));
                return 'clicked';
              },
            },
          },
          snapshot: async () => ({ url: '', title: '', items: [], text: '' }),
          picture: () => null,
        }) as unknown as ReturnType<typeof createBrowserTools>,
    );
    return { ran, release };
  };

  const call = (
    port: ReturnType<typeof openPort>,
    callId: string,
    element: number,
    turn = 'gen_1',
  ) =>
    port.emit({
      type: 'tool:run',
      callId,
      generationId: turn,
      name: 'browser_click',
      arguments: { element },
      tabId: 7,
      auto: false,
    });

  it('abandons it at the deadline, and the session still works afterwards', async () => {
    vi.useFakeTimers();
    try {
      const { ran } = releasable();
      const port = openPort();

      call(port, 'stuck', 1);
      await vi.waitFor(() => expect(ran).toEqual([1]));
      await vi.advanceTimersByTimeAsync(300_000);

      // The agent is owed an answer even though the call never came back.
      expect(frames(port, 'tool:result')).toContainEqual(
        expect.objectContaining({ callId: 'stuck', ok: false }),
      );

      // And the queue is free: a call from a LATER turn runs. Its own turn is
      // what distinguishes it from a sibling of the one that was given up on.
      call(port, 'after', 2, 'gen_2');
      await vi.waitFor(() => expect(ran).toEqual([1, 2]));
    } finally {
      vi.useRealTimers();
    }
  });

  // Running one now would drive the page during a later turn, for an answer
  // nobody is waiting for any more — and a step's calls share a deadline, so
  // one hanging to the end of it expires its siblings with it.
  it('does not touch the page for a call whose turn is already over', async () => {
    vi.useFakeTimers();
    try {
      const { ran } = releasable();
      const port = openPort();

      call(port, 'hangs', 1);
      call(port, 'sibling', 9);
      await vi.waitFor(() => expect(ran).toEqual([1]));

      await vi.advanceTimersByTimeAsync(300_000);

      expect(ran).not.toContain(9);
      // Both are answered: an unanswered call stalls the turn regardless.
      for (const callId of ['hangs', 'sibling'])
        expect(frames(port, 'tool:result')).toContainEqual(
          expect.objectContaining({ callId, ok: false }),
        );
    } finally {
      vi.useRealTimers();
    }
  });

  // The local run's controller is nulled by its own `finally`; sharing it meant
  // a call left it set, and every later run was refused as already going.
  it('leaves a later run able to start', async () => {
    vi.mocked(createBrowserTools).mockImplementation(
      () =>
        ({
          tools: { click: { execute: async () => 'clicked' } },
          snapshot: async () => ({ url: '', title: '', items: [], text: '' }),
          picture: () => null,
        }) as unknown as ReturnType<typeof createBrowserTools>,
    );
    const port = openPort();
    port.emit({
      type: 'tool:run',
      callId: 'c1',
      name: 'browser_click',
      arguments: {},
      tabId: 7,
      auto: true,
    });
    await vi.waitFor(() => expect(frames(port, 'tool:result')).toHaveLength(1));

    port.emit({ type: 'run', tabId: 7, goal: 'go', creds });

    await vi.waitFor(() => expect(frames(port, 'error')).toHaveLength(0));
  });
});

/**
 * What a bare clock comparison lets through. A sibling that arrived a moment
 * after the call that hung has a deadline a moment later too, so when the
 * queue frees at the first one's deadline the second is not yet expired by the
 * clock — and would drive the page for a step the agent has given up on.
 */
describe('a sibling of a call that hung', () => {
  const hangingTools = (ran: number[]) =>
    vi.mocked(createBrowserTools).mockImplementation(
      () =>
        ({
          tools: {
            click: {
              execute: async (args: { element: number }) => {
                ran.push(args.element);
                await new Promise<never>(() => {});
              },
            },
          },
          snapshot: async () => ({ url: '', title: '', items: [], text: '' }),
          picture: () => null,
        }) as unknown as ReturnType<typeof createBrowserTools>,
    );

  const call = (
    port: ReturnType<typeof openPort>,
    callId: string,
    element: number,
    turn = 'gen_1',
  ) =>
    port.emit({
      type: 'tool:run',
      callId,
      generationId: turn,
      name: 'browser_click',
      arguments: { element },
      tabId: 7,
      auto: false,
    });

  it('is left alone even though its own deadline has not quite passed', async () => {
    vi.useFakeTimers();
    try {
      const ran: number[] = [];
      hangingTools(ran);
      const port = openPort();

      call(port, 'hangs', 1);
      await vi.waitFor(() => expect(ran).toEqual([1]));
      // Arrives later, so its deadline is later: the clock alone would admit it.
      await vi.advanceTimersByTimeAsync(5_000);
      call(port, 'sibling', 9);

      await vi.advanceTimersByTimeAsync(300_000);

      expect(ran).not.toContain(9);
      expect(frames(port, 'tool:result')).toContainEqual(
        expect.objectContaining({ callId: 'sibling', ok: false }),
      );
    } finally {
      vi.useRealTimers();
    }
  });

  // The panel is gone, so nobody is watching the page it would act on. The
  // blocker is released after the close so the queue really does reach the one
  // behind it — a test that leaves it stuck would pass without the check.
  it('is left alone when the panel closes while it waits', async () => {
    const ran: number[] = [];
    const release: Array<() => void> = [];
    vi.mocked(createBrowserTools).mockImplementation(
      () =>
        ({
          tools: {
            click: {
              execute: async (args: { element: number }) => {
                ran.push(args.element);
                await new Promise<void>((resolve) => release.push(resolve));
                return 'clicked';
              },
            },
          },
          snapshot: async () => ({ url: '', title: '', items: [], text: '' }),
          picture: () => null,
        }) as unknown as ReturnType<typeof createBrowserTools>,
    );
    const port = openPort();

    call(port, 'first', 1);
    await vi.waitFor(() => expect(ran).toEqual([1]));
    call(port, 'queued', 9);

    port.close();
    release.forEach((resolve) => resolve());

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(ran).not.toContain(9);
  });

  it('is left alone after Stop', async () => {
    vi.useFakeTimers();
    try {
      const ran: number[] = [];
      hangingTools(ran);
      const port = openPort();

      call(port, 'hangs', 1);
      await vi.waitFor(() => expect(ran).toEqual([1]));
      call(port, 'queued', 9);

      port.emit({ type: 'stop' });
      await vi.advanceTimersByTimeAsync(300_000);

      expect(ran).not.toContain(9);
      expect(frames(port, 'tool:result')).toContainEqual(
        expect.objectContaining({ callId: 'queued', ok: false }),
      );
    } finally {
      vi.useRealTimers();
    }
  });
});

// A later turn's calls can be queued behind a call that is still holding the
// page. Giving up on the held one must not take them with it.
describe('a later turn queued behind a hung call', () => {
  it('still runs once the queue frees', async () => {
    vi.useFakeTimers();
    try {
      const ran: number[] = [];
      vi.mocked(createBrowserTools).mockImplementation(
        () =>
          ({
            tools: {
              click: {
                execute: async (args: { element: number }) => {
                  ran.push(args.element);
                  if (args.element === 1) await new Promise<never>(() => {});
                  return 'clicked';
                },
              },
            },
            snapshot: async () => ({ url: '', title: '', items: [], text: '' }),
            picture: () => null,
          }) as unknown as ReturnType<typeof createBrowserTools>,
      );
      const port = openPort();
      const call = (callId: string, element: number, turn: string) =>
        port.emit({
          type: 'tool:run',
          callId,
          generationId: turn,
          name: 'browser_click',
          arguments: { element },
          tabId: 7,
          auto: false,
        });

      call('hangs', 1, 'gen_1');
      await vi.waitFor(() => expect(ran).toEqual([1]));
      call('sibling', 8, 'gen_1');
      call('next-turn', 9, 'gen_2');

      await vi.advanceTimersByTimeAsync(300_000);

      // The sibling went with the turn it belonged to; the next turn did not.
      expect(ran).not.toContain(8);
      await vi.waitFor(() => expect(ran).toContain(9));
    } finally {
      vi.useRealTimers();
    }
  });

  // An app that sends no turn gives every call the same empty one, so treating
  // that as a turn would refuse the rest of the session after one hang.
  it('is not refused when the app sends no turn at all', async () => {
    vi.useFakeTimers();
    try {
      const ran: number[] = [];
      vi.mocked(createBrowserTools).mockImplementation(
        () =>
          ({
            tools: {
              click: {
                execute: async (args: { element: number }) => {
                  ran.push(args.element);
                  if (args.element === 1) await new Promise<never>(() => {});
                  return 'clicked';
                },
              },
            },
            snapshot: async () => ({ url: '', title: '', items: [], text: '' }),
            picture: () => null,
          }) as unknown as ReturnType<typeof createBrowserTools>,
      );
      const port = openPort();
      const call = (callId: string, element: number) =>
        port.emit({
          type: 'tool:run',
          callId,
          generationId: '',
          name: 'browser_click',
          arguments: { element },
          tabId: 7,
          auto: false,
        });

      call('hangs', 1);
      await vi.waitFor(() => expect(ran).toEqual([1]));
      await vi.advanceTimersByTimeAsync(300_000);

      call('later', 9);
      await vi.waitFor(() => expect(ran).toContain(9));
    } finally {
      vi.useRealTimers();
    }
  });
});

/**
 * What the call's number settles that its turn alone could not.
 *
 * Numbering every call as it arrives says exactly which ones were already
 * queued when something was given up on — without a clock, and without
 * needing the app to send a turn at all.
 */
describe('giving up by call number', () => {
  const hangOn = (hangFor: number, ran: number[]) =>
    vi.mocked(createBrowserTools).mockImplementation(
      () =>
        ({
          tools: {
            click: {
              execute: async (args: { element: number }) => {
                ran.push(args.element);
                if (args.element === hangFor)
                  await new Promise<never>(() => {});
                return 'clicked';
              },
            },
          },
          snapshot: async () => ({ url: '', title: '', items: [], text: '' }),
          picture: () => null,
        }) as unknown as ReturnType<typeof createBrowserTools>,
    );

  const call = (
    port: ReturnType<typeof openPort>,
    callId: string,
    element: number,
    turn: string,
  ) =>
    port.emit({
      type: 'tool:run',
      callId,
      generationId: turn,
      name: 'browser_click',
      arguments: { element },
      tabId: 7,
      auto: false,
    });

  // The agent is told the call failed and tries something else in the SAME
  // turn. Refusing by turn alone refused that follow-up for good.
  it('runs a follow-up the agent makes in the same turn after the failure', async () => {
    vi.useFakeTimers();
    try {
      const ran: number[] = [];
      hangOn(1, ran);
      const port = openPort();

      call(port, 'hangs', 1, 'gen_1');
      await vi.waitFor(() => expect(ran).toEqual([1]));
      await vi.advanceTimersByTimeAsync(300_000);
      expect(frames(port, 'tool:result')).toContainEqual(
        expect.objectContaining({ callId: 'hangs', ok: false }),
      );

      call(port, 'retry', 2, 'gen_1');

      await vi.waitFor(() => expect(ran).toContain(2));
    } finally {
      vi.useRealTimers();
    }
  });

  // An app that sends no turn gives every call the same empty one, so Stop
  // cannot be expressed as "this turn is over".
  it('stops queued calls from an app that sends no turn', async () => {
    vi.useFakeTimers();
    try {
      const ran: number[] = [];
      hangOn(1, ran);
      const port = openPort();

      call(port, 'hangs', 1, '');
      await vi.waitFor(() => expect(ran).toEqual([1]));
      call(port, 'queued', 9, '');

      port.emit({ type: 'stop' });
      await vi.advanceTimersByTimeAsync(300_000);

      expect(ran).not.toContain(9);
      expect(frames(port, 'tool:result')).toContainEqual(
        expect.objectContaining({ callId: 'queued', ok: false }),
      );
    } finally {
      vi.useRealTimers();
    }
  });

  // Same empty turn, so only the number tells the abandoned step from the one
  // the agent went on to make.
  it('still runs a later call from an app that sends no turn', async () => {
    vi.useFakeTimers();
    try {
      const ran: number[] = [];
      hangOn(1, ran);
      const port = openPort();

      call(port, 'hangs', 1, '');
      await vi.waitFor(() => expect(ran).toEqual([1]));
      call(port, 'sibling', 8, '');
      await vi.advanceTimersByTimeAsync(300_000);

      // The sibling was queued when the hang was given up on.
      expect(ran).not.toContain(8);

      call(port, 'later', 9, '');
      await vi.waitFor(() => expect(ran).toContain(9));
    } finally {
      vi.useRealTimers();
    }
  });
});

// The agent sends how long it will wait. Using a constant instead only
// happened to match, and would hold the page past the point anyone cares.
describe('the deadline the agent gave', () => {
  const hang = (ran: number[]) =>
    vi.mocked(createBrowserTools).mockImplementation(
      () =>
        ({
          tools: {
            click: {
              execute: async (args: { element: number }) => {
                ran.push(args.element);
                await new Promise<never>(() => {});
              },
            },
          },
          snapshot: async () => ({ url: '', title: '', items: [], text: '' }),
          picture: () => null,
        }) as unknown as ReturnType<typeof createBrowserTools>,
    );

  const call = (port: ReturnType<typeof openPort>, timeoutSeconds: number) =>
    port.emit({
      type: 'tool:run',
      callId: 'c',
      generationId: 'gen_1',
      timeoutSeconds,
      name: 'browser_click',
      arguments: { element: 1 },
      tabId: 7,
      auto: false,
    });

  it('gives up when the agent does, not 300s later', async () => {
    vi.useFakeTimers();
    try {
      const ran: number[] = [];
      hang(ran);
      const port = openPort();

      call(port, 30);
      await vi.waitFor(() => expect(ran).toEqual([1]));

      await vi.advanceTimersByTimeAsync(29_000);
      expect(frames(port, 'tool:result')).toHaveLength(0);

      await vi.advanceTimersByTimeAsync(2_000);
      expect(frames(port, 'tool:result')).toContainEqual(
        expect.objectContaining({ callId: 'c', ok: false }),
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('falls back to its own when the app sends none', async () => {
    vi.useFakeTimers();
    try {
      const ran: number[] = [];
      hang(ran);
      const port = openPort();

      call(port, 0);
      await vi.waitFor(() => expect(ran).toEqual([1]));

      await vi.advanceTimersByTimeAsync(299_000);
      expect(frames(port, 'tool:result')).toHaveLength(0);

      await vi.advanceTimersByTimeAsync(2_000);
      expect(frames(port, 'tool:result')).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });
});

/**
 * The tool set a turn shares needs the debugger: the real clicks and every
 * typed field go through it, and its session is what keeps this worker alive
 * while a confirmation waits.
 */
describe('the turn’s debugger session', () => {
  const tools = () =>
    vi.mocked(createBrowserTools).mockReturnValue({
      tools: { click: { execute: async () => 'clicked' } },
      snapshot: async () => ({ url: '', title: '', items: [], text: '' }),
      picture: () => null,
    } as unknown as ReturnType<typeof createBrowserTools>);

  const call = (port: ReturnType<typeof openPort>, callId = 'c1') =>
    port.emit({
      type: 'tool:run',
      callId,
      generationId: 'gen_1',
      timeoutSeconds: 60,
      name: 'browser_click',
      arguments: {},
      tabId: 7,
      auto: true,
    });

  // Without it every click and every typed field fails on an unattached tab,
  // so the call is answered rather than left to look like it worked.
  it('answers the call when the tab will not attach', async () => {
    tools();
    chromeStub.stub.debugger.attach.mockRejectedValue(
      new Error('Another debugger is already attached'),
    );
    const port = openPort();

    call(port);

    await vi.waitFor(() =>
      expect(frames(port, 'tool:result')).toContainEqual(
        expect.objectContaining({ callId: 'c1', ok: false }),
      ),
    );
  });

  // The user closed Chrome's bar or opened DevTools. The calls cannot act any
  // more, so they are told — the real tools check the signal between steps and
  // on every retry, which is how the call ends rather than waiting out its
  // deadline pretending to work.
  it('tells the calls when the debugger goes away', async () => {
    let seen: AbortSignal | undefined;
    vi.mocked(createBrowserTools).mockReturnValue({
      tools: {
        click: {
          execute: async (
            _args: unknown,
            options: { abortSignal?: AbortSignal },
          ) => {
            seen = options.abortSignal;
            return new Promise<string>(() => {});
          },
        },
      },
      snapshot: async () => ({ url: '', title: '', items: [], text: '' }),
      picture: () => null,
    } as unknown as ReturnType<typeof createBrowserTools>);
    const port = openPort();

    call(port);
    await vi.waitFor(() => expect(seen).toBeDefined());
    expect(seen!.aborted).toBe(false);

    for (const listener of [...chromeStub.detached])
      listener({ tabId: 7 }, 'canceled_by_user');

    await vi.waitFor(() => expect(seen!.aborted).toBe(true));
  });

  // A turn has no end signal, so the tab is released once its calls stop
  // arriving — Chrome's debug bar down and the overlay off.
  it('releases the tab once the calls stop coming', async () => {
    vi.useFakeTimers();
    try {
      tools();
      const port = openPort();

      call(port);
      await vi.waitFor(() =>
        expect(frames(port, 'tool:result')).toHaveLength(1),
      );
      expect(chromeStub.stub.debugger.detach).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(90_000);

      expect(chromeStub.stub.debugger.detach).toHaveBeenCalledWith({
        tabId: 7,
      });
    } finally {
      vi.useRealTimers();
    }
  });
});

// The relay can hold a call for seconds. Starting its clock on arrival would
// hand it a whole budget the agent has already waited through.
describe('a call delayed on its way here', () => {
  it('gets what is left of its budget, not a fresh one', async () => {
    vi.useFakeTimers();
    try {
      const ran: number[] = [];
      vi.mocked(createBrowserTools).mockReturnValue({
        tools: {
          click: {
            execute: async (args: { element: number }) => {
              ran.push(args.element);
              await new Promise<never>(() => {});
            },
          },
        },
        snapshot: async () => ({ url: '', title: '', items: [], text: '' }),
        picture: () => null,
      } as unknown as ReturnType<typeof createBrowserTools>);
      const port = openPort();

      // Posted 50s ago with a 60s budget: ten left, not sixty.
      port.emit({
        type: 'tool:run',
        callId: 'late',
        generationId: 'gen_1',
        timeoutSeconds: 60,
        postedAt: Date.now() - 50_000,
        name: 'browser_click',
        arguments: { element: 1 },
        tabId: 7,
        auto: true,
      });
      await vi.waitFor(() => expect(ran).toEqual([1]));

      await vi.advanceTimersByTimeAsync(11_000);

      expect(frames(port, 'tool:result')).toContainEqual(
        expect.objectContaining({ callId: 'late', ok: false }),
      );
    } finally {
      vi.useRealTimers();
    }
  });
});
