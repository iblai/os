import { beforeEach, describe, expect, it, vi } from 'vitest';
import { handleBrowsePort } from '../browse-worker';
import {
  fakePort,
  installChromeStub,
  SESSION,
  type ChromeStub,
} from './chrome.stub';

/**
 * The real `createBrowserTools`, not the stub the rest of this file uses. Two
 * things only show here: a click asks before it acts, which depends on the
 * snapshot an earlier call in the same turn left behind, and the debugger is
 * attached so the click can happen at all.
 */
let chromeStub: ChromeStub;

beforeEach(() => {
  localStorage.clear();
  for (const [key, value] of Object.entries(SESSION))
    localStorage.setItem(key, value);
  chromeStub = installChromeStub();
});

/** What one frame's reader returns; `mergeFrames` needs frame 0 to answer. */
const PAY_FRAME = {
  url: 'https://shop.test/checkout',
  title: 'Checkout',
  excerpt: 'Checkout',
  items: [
    { n: 1, role: 'button', name: 'Place order', submit: true, rect: null },
  ],
  dropped: 0,
};

const open = () => {
  const port = fakePort();
  handleBrowsePort(port as unknown as chrome.runtime.Port);
  return port;
};

const call = (
  port: ReturnType<typeof fakePort>,
  callId: string,
  name: string,
  args: Record<string, unknown>,
) =>
  port.emit({
    type: 'tool:run',
    callId,
    generationId: 'gen_1',
    timeoutSeconds: 60,
    name,
    arguments: args,
    tabId: 7,
    auto: false,
  });

const frames = (port: ReturnType<typeof fakePort>, type: string) =>
  port.sent.filter((m) => (m as { type: string }).type === type);

describe('a client-tool call against the real tool set', () => {
  it('attaches the debugger before it drives the page', async () => {
    const port = open();

    call(port, 'c1', 'browser_read_page', {});

    await vi.waitFor(() => expect(frames(port, 'tool:result')).toHaveLength(1));
    expect(chromeStub.stub.debugger.attach).toHaveBeenCalledWith(
      { tabId: 7 },
      expect.any(String),
    );
  });

  // The snapshot a read leaves behind is what tells a later click that the
  // button submits — and so that it has to ask first.
  it('asks before clicking a button the page marks as submitting', async () => {
    chromeStub.stub.scripting.executeScript.mockImplementation(
      async (injection: { target?: { frameIds?: number[] } }) => [
        { frameId: injection.target?.frameIds?.[0] ?? 0, result: PAY_FRAME },
      ],
    );
    const port = open();

    call(port, 'read', 'browser_read_page', {});
    await vi.waitFor(() => expect(frames(port, 'tool:result')).toHaveLength(1));

    call(port, 'click', 'browser_click', { element: 1 });

    await vi.waitFor(() => expect(frames(port, 'confirm')).toHaveLength(1));
    expect(
      (frames(port, 'confirm')[0] as { description: string }).description,
    ).toMatch(/Place order/);
  });
});
