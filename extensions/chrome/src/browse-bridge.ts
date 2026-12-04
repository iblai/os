// The seam between the mentor app in the iframe and the agent loop in the
// service worker. The app cannot reach chrome.* (it is an ordinary page on
// another origin) and the worker cannot reach localStorage, so the panel sits in
// the middle: it validates every frame, attaches the session, and relays.
import { BROWSE_PORT, type OutboundMessage } from './browse-protocol';
import { credentials } from './auth';
import { t } from './i18n';
import { mentorIframe } from './mentor-frame';

export const READY = 'MENTOR:BROWSE_READY';
export const EVENT = 'MENTOR:BROWSE_EVENT';

/**
 * How long one relay may hold the queue. Only the tab lookup happens here, so
 * this is a guard against a chrome call that never answers, not a work budget.
 */
const RELAY_TIMEOUT_MS = 10_000;

type FromApp =
  | { type: 'MENTOR:BROWSE_HELLO' }
  | { type: 'MENTOR:RECORD_START' }
  | { type: 'MENTOR:RECORD_STOP' }
  | { type: 'MENTOR:BROWSE_RUN'; goal: string; auto?: unknown }
  | { type: 'MENTOR:BROWSE_STOP' }
  | { type: 'MENTOR:BROWSE_CONFIRM'; id: unknown; ok: unknown }
  | { type: 'MENTOR:TOOL_LIST' }
  | {
      type: 'MENTOR:TOOL_RUN';
      callId: unknown;
      generationId?: unknown;
      timeoutSeconds?: unknown;
      postedAt?: unknown;
      name: unknown;
      arguments: unknown;
      auto?: unknown;
    };

const HANDLED = new Set<string>([
  'MENTOR:BROWSE_HELLO',
  'MENTOR:BROWSE_RUN',
  'MENTOR:BROWSE_STOP',
  'MENTOR:BROWSE_CONFIRM',
  'MENTOR:RECORD_START',
  'MENTOR:RECORD_STOP',
  'MENTOR:TOOL_RUN',
  'MENTOR:TOOL_LIST',
]);

function originOf(host: Element): string | null {
  try {
    return new URL(host.getAttribute('mentorurl') || '').origin;
  } catch {
    return null;
  }
}

/**
 * Wires the bridge for one `<agent-ai>` host. Returns a disposer.
 *
 * The port is opened lazily on the first run and kept for the panel's lifetime:
 * it is what holds the service worker alive, so opening it before there is
 * anything to do would just keep a worker warm for nothing.
 */
export function startBrowseBridge(host: Element): () => void {
  let port: chrome.runtime.Port | null = null;
  let disposed = false;

  const toApp = (payload: OutboundMessage | { type: string }) => {
    const iframe = mentorIframe(host);
    const origin = originOf(host);
    if (!iframe?.contentWindow || !origin) return;
    const type = 'type' in payload && payload.type === READY ? READY : EVENT;
    iframe.contentWindow.postMessage(
      type === READY ? { type: READY } : { type: EVENT, payload },
      origin,
    );
  };

  const connect = () => {
    if (port) return port;
    port = chrome.runtime.connect({ name: BROWSE_PORT });
    port.onMessage.addListener((outbound: OutboundMessage) => toApp(outbound));
    port.onDisconnect.addListener(() => {
      port = null;
      // Tearing the bridge down ourselves is not the worker dying, and the
      // iframe is going away with us.
      if (disposed) return;
      // A worker that dies mid-run cannot report it — the port it would report
      // over is what just went away. Without this the app waits forever.
      //
      // Both frames: `worker:gone` says what happened, and the `error` is
      // what an app older than that frame shows the user. An app that reads
      // `worker:gone` must ignore `error`, which also arrives on a live port
      // when something smaller fails.
      toApp({ type: 'worker:gone', message: t('errorWorkerGone') });
      toApp({ type: 'error', message: t('errorWorkerGone') });
    });
    return port;
  };

  /**
   * The tab to drive, resolved HERE rather than in the worker. A worker has no
   * window of its own, so it can only ask for the last-focused one — and
   * undocked DevTools is a window, so debugging the extension made it pick
   * `devtools://`. The panel is in the browser window by construction.
   */
  const activeTab = async () => {
    const { id: windowId } = await chrome.windows.getCurrent();
    const [tab] = await chrome.tabs.query({ active: true, windowId });
    return tab;
  };

  /**
   * Everything the panel sends on is numbered as it arrives, and Stop records
   * the last number it saw. Anything up to that number is still waiting on a
   * tab lookup here — a tool call behind the ones queued ahead of it, or a run
   * on its own — and belongs to the turn being stopped, so it is answered here
   * instead of being sent on. What the user's next message produces is
   * numbered higher and goes on as usual.
   *
   * The worker cannot do this for us: by the time one of these reaches it, it
   * is simply the newest thing it has seen.
   */
  let nextCall = 0;
  let stoppedThrough = -1;

  const startRun = async (goal: string, auto: boolean) => {
    const seq = nextCall++;
    const creds = credentials();
    if (!creds) {
      toApp({ type: 'error', message: t('errorAccess') });
      return;
    }
    const tab = await activeTab();
    // Before the tab branch, so a stopped run whose tab went away is not
    // reported as a missing tab. Stop can arrive while the lookup above is
    // out, and the `stop` that follows reaches a worker with nothing to abort
    // — or no port at all, on the first run of a session — so the run must not
    // start. It still owes the app an ending, or an app waiting for one sits
    // in "running" for good.
    if (seq <= stoppedThrough) {
      toApp({ type: 'done', text: '' });
      return;
    }
    if (!tab?.id) {
      toApp({ type: 'error', message: t('noActiveTab', tab?.url ?? '') });
      return;
    }
    // Credentials go DOWN to the worker only; they are never posted back into
    // the iframe.
    connect().postMessage({ type: 'run', goal, creds, tabId: tab.id, auto });
    toApp({ type: 'ack' });
  };

  /**
   * Relayed in arrival order. The worker runs the calls one at a time in the
   * order they reach it, so resolving each one's tab first — two chrome round
   * trips — would decide that order by which lookup happened to answer first.
   *
   * Bounded, because the chain is now shared: a lookup that never answers
   * would otherwise strand every later call here, where the worker cannot even
   * answer them.
   */
  let relayed: Promise<unknown> = Promise.resolve();
  const inArrivalOrder = (fn: () => Promise<void>) => {
    relayed = relayed.then(fn, fn).catch(() => undefined);
  };

  /**
   * One tool the platform agent asked for. The call's own id comes back with
   * the result, so several calls in a step can be sent without waiting.
   *
   * A tab we cannot resolve is answered, not dropped: the agent waits on every
   * call it makes, and an unanswered one stalls the turn until it times out.
   *
   * Its own budget starts when the queue reaches it, not when it arrived: a
   * shared budget would report the last of several calls failed before its
   * turn to be relayed had even come. Giving up is final — a lookup that
   * answers afterwards must not post, or the worker would take it for a fresh
   * call, stamp a new deadline on it, and drive the page for a turn that is
   * over.
   */
  const runTool = (
    callId: string,
    generationId: string,
    timeoutSeconds: number,
    postedAt: number,
    name: string,
    args: Record<string, unknown>,
    auto: boolean,
  ) => {
    const seq = nextCall++;
    return inArrivalOrder(async () => {
      let gaveUp = false;
      let giveUp: ReturnType<typeof setTimeout> | undefined;
      const refuse = (output: string) =>
        toApp({ type: 'tool:result', callId, ok: false, output });
      if (seq <= stoppedThrough) return refuse(t('errorToolTooLate'));
      try {
        const tab = await Promise.race([
          activeTab(),
          new Promise<undefined>((resolve) => {
            giveUp = setTimeout(() => {
              gaveUp = true;
              resolve(undefined);
            }, RELAY_TIMEOUT_MS);
          }),
        ]);
        if (gaveUp) return refuse(t('errorToolNoAnswer'));
        // Again, because the lookup above is where a call waits: Stop may have
        // arrived while this one was suspended on it, and once sent on there
        // is nothing to mark it as stopped — to the worker it is simply the
        // newest call it has seen.
        if (seq <= stoppedThrough) return refuse(t('errorToolTooLate'));
        if (!tab?.id) return refuse(t('noActiveTab', tab?.url ?? ''));
        connect().postMessage({
          type: 'tool:run',
          callId,
          generationId,
          timeoutSeconds,
          postedAt,
          name,
          arguments: args,
          tabId: tab.id,
          auto,
        });
      } catch {
        // The window lookup or the port threw — an extension reloaded under an
        // open panel does both. Nothing downstream knows about this call, so
        // the answer has to come from here or the agent waits out its timeout.
        refuse(t('errorWorkerGone'));
      } finally {
        // The lookup won the race, so this would otherwise sit for the rest of
        // the budget — one live timer per call for as long as the panel is open.
        clearTimeout(giveUp);
      }
    });
  };

  /** Silent when there is no tab: the app simply offers the agent no tools. */
  const listTools = async () => {
    const tab = await activeTab();
    if (!tab?.id) return;
    connect().postMessage({ type: 'tools:list', tabId: tab.id });
  };

  const startRecording = async () => {
    const tab = await activeTab();
    if (!tab?.id) {
      toApp({ type: 'error', message: t('noActiveTab', tab?.url ?? '') });
      return;
    }
    connect().postMessage({ type: 'record:start', tabId: tab.id });
  };

  const onMessage = (event: MessageEvent) => {
    const data = event.data as FromApp | null;
    if (!data || typeof data.type !== 'string' || !HANDLED.has(data.type))
      return;
    // Both checks matter: the origin alone would accept a same-origin popup the
    // page opened, and the source alone would accept a navigated-away iframe.
    const iframe = mentorIframe(host);
    if (!iframe?.contentWindow || event.source !== iframe.contentWindow) return;
    if (event.origin !== originOf(host)) return;

    switch (data.type) {
      case 'MENTOR:BROWSE_HELLO':
        toApp({ type: READY });
        break;
      case 'MENTOR:BROWSE_RUN':
        // `=== true` and not a cast: this arrives from the iframe, so the one
        // field that decides whether the user is asked before an action is
        // coerced here rather than trusted.
        void startRun(data.goal, data.auto === true);
        break;
      case 'MENTOR:BROWSE_STOP':
        stoppedThrough = nextCall - 1;
        port?.postMessage({ type: 'stop' });
        break;
      case 'MENTOR:BROWSE_CONFIRM':
        // Checked, not relayed: this decides whether an action the user was
        // asked about goes ahead, and it arrives from the iframe.
        if (typeof data.id !== 'number') break;
        port?.postMessage({
          type: 'confirm',
          id: data.id,
          ok: data.ok === true,
        });
        break;
      case 'MENTOR:TOOL_LIST':
        void listTools();
        break;
      case 'MENTOR:TOOL_RUN': {
        // Shapes are checked here, not trusted: this arrives from the iframe.
        const callId = typeof data.callId === 'string' ? data.callId : null;
        const name = typeof data.name === 'string' ? data.name : null;
        if (!callId || !name) break;
        const args =
          data.arguments && typeof data.arguments === 'object'
            ? (data.arguments as Record<string, unknown>)
            : {};
        // The turn it belongs to, so the worker can tell one step's calls from
        // the next turn's. Absent from an app older than this field.
        const generationId =
          typeof data.generationId === 'string' ? data.generationId : '';
        // Checked like every other field from the iframe: a budget is a
        // positive number or it is nothing, and the worker falls back.
        const timeoutSeconds =
          typeof data.timeoutSeconds === 'number' &&
          Number.isFinite(data.timeoutSeconds) &&
          data.timeoutSeconds > 0
            ? data.timeoutSeconds
            : 0;
        const postedAt =
          typeof data.postedAt === 'number' &&
          Number.isFinite(data.postedAt) &&
          data.postedAt > 0
            ? data.postedAt
            : 0;
        runTool(
          callId,
          generationId,
          timeoutSeconds,
          postedAt,
          name,
          args,
          data.auto === true,
        );
        break;
      }
      case 'MENTOR:RECORD_START':
        void startRecording();
        break;
      case 'MENTOR:RECORD_STOP':
        port?.postMessage({ type: 'record:stop' });
        break;
    }
  };

  window.addEventListener('message', onMessage);
  return () => {
    disposed = true;
    window.removeEventListener('message', onMessage);
    port?.disconnect();
    port = null;
  };
}
