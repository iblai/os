import type { ModelMessage, ToolSet } from 'ai';
import {
  buildModel,
  isMissingCredential,
  listModels,
  MISSING_CREDENTIAL,
  MODEL_PREFERENCE,
  pickModel,
  pruneOldSnapshots,
  runAgent,
  wantsPicture,
  type AgentEvent,
  type Credentials,
} from './agent';
import { startHud, type Hud } from './hud';
import {
  HUD_STOP,
  RECORDER_STEP,
  unwatchPage,
  watchPage,
  type RecordedEvent,
} from './page-scripts';
import { Recording } from './recorder';
import { SECRET_FIELDS } from './secret-fields';
import { attach, detach, onDetach, realInput } from './real-input';
import { t as translate, userLanguage } from './i18n';
import { userTurn } from './prompt';
import {
  apiBases,
  completionsBase,
  blockedByBrowser,
  injectable,
  loadSettings,
  saveSettings,
} from './settings';
import {
  BROWSE_PORT,
  type InboundMessage,
  type OutboundMessage,
} from './browse-protocol';
import { logLine } from './log-line';
import { createBrowserTools } from './tools';
import { runClientTool, toClientToolDefinitions } from './client-tools';

// Open the side panel when the toolbar icon is clicked.
// (setPanelBehavior is the supported MV3 way to bind the action to the panel.)
export function enablePanelOnActionClick(): void {
  if (!chrome.sidePanel?.setPanelBehavior) return;
  chrome.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((err) => console.error('[ibl.ai] setPanelBehavior failed:', err));
}

/**
 * How long one client-tool call is worth when the app does not say. The agent
 * sends its own figure with the call; either way a call that has not run by
 * then is answered without touching the page, and one that overruns is
 * abandoned so the queue behind it moves on.
 */
const DEFAULT_CALL_DEADLINE_MS = 300_000;

const message = (err: unknown) =>
  translate('errorGeneric', err instanceof Error ? err.message : String(err));

/**
 * The two statuses worth their own wording: the model is reachable but the
 * platform is out of credits (402), or the session has expired (401). Anything
 * else keeps the provider's own message.
 */
function describeRunError(event: AgentEvent & { type: 'error' }): string {
  if (event.statusCode === 402) return translate('errorCredits');
  if (event.statusCode === 401) return translate('errorAccess');
  return translate('errorGeneric', event.message);
}

/** Why a run ended early, when it did — otherwise the limit is invisible. */
const stopNote = (stoppedBy: 'time' | null) =>
  stoppedBy === 'time' ? translate('timeLimit') : undefined;

/**
 * One browse session per connected port. The port is what keeps this worker
 * alive: MV3 tears an idle worker down after ~30s, and every message over an
 * open port resets that timer, so a run survives only while the panel holding
 * the port stays open — which is exactly as long as the user is watching.
 */
export function handleBrowsePort(port: chrome.runtime.Port): void {
  let controller: AbortController | null = null;
  let history: ModelMessage[] = [];
  /** The tab the live run is driving; only its overlay may end that run. */
  let drivenTab: number | null = null;
  const pending = new Map<number, (ok: boolean) => void>();
  let nextConfirm = 0;
  // Set per run from the app's Approvals setting. Automatic means no card is
  // ever raised — the action is still logged, so the user sees it happen.
  let autoApprove = false;

  const send = (outbound: OutboundMessage) => port.postMessage(outbound);

  // Stop pressed on the page itself. The page cannot reach this channel —
  // there is no externally_connectable — so the sender is one of our own
  // injected scripts; the tab check is what keeps an overlay another run left
  // behind from ending this one.
  const onStopFromPage = (
    message: unknown,
    sender: chrome.runtime.MessageSender,
  ): void => {
    if ((message as { type?: string } | null)?.type !== HUD_STOP) return;
    if (sender.id !== chrome.runtime.id) return;
    if (drivenTab === null || sender.tab?.id !== drivenTab) return;
    controller?.abort();
  };
  chrome.runtime.onMessage.addListener(onStopFromPage);

  /**
   * The call being run right now. Calls are serialised, so this is accurate
   * while one runs — and `confirm` has to read ITS Approvals setting, not
   * whatever the port was last told: a call abandoned while stuck and resumed
   * after an Automatic one would otherwise approve itself.
   */
  let runningCall: { auto: boolean } | null = null;

  const confirm = (description: string, signal?: AbortSignal) => {
    if (runningCall ? runningCall.auto : autoApprove)
      return Promise.resolve(true);
    // Already abandoned: a listener added after the abort never fires.
    if (signal?.aborted) return Promise.resolve(false);
    return new Promise<boolean>((resolve) => {
      const id = nextConfirm++;
      const settle = (ok: boolean) => {
        if (pending.delete(id)) resolve(ok);
      };
      pending.set(id, settle);
      signal?.addEventListener('abort', () => settle(false), { once: true });
      send({ type: 'confirm', id, description });
    });
  };

  const run = async (
    goal: string,
    creds: Credentials,
    tabId: number,
    auto: boolean,
  ) => {
    if (controller) {
      send({ type: 'error', message: translate('errorRunInProgress') });
      return;
    }
    const controllerForRun = (controller = new AbortController());
    autoApprove = auto;
    // The user closed Chrome's debug bar or opened DevTools mid-run: the run
    // is aborted and ends saying so, never quietly on scripted clicks.
    let lostRealInput = false;
    let stopWatching: (() => void) | undefined;
    let hud: Hud | null = null;
    try {
      const settings = await loadSettings();
      // A model cached under a different preference is stale, not a choice: the
      // user has no way to pick one, so the cache exists only to save a round
      // trip.
      const preference = MODEL_PREFERENCE[0];
      let unusable = settings.unusable ?? [];
      let listed: string[] = [];
      let model =
        settings.preference === preference && !unusable.includes(settings.model)
          ? settings.model
          : '';
      if (!model) {
        listed = await listModels(creds, apiBases());
        model = pickModel(listed, unusable);
        if (!model) {
          send({ type: 'error', message: translate('noModels') });
          return;
        }
        await saveSettings({ model, preference, unusable });
      }
      /**
       * What to try after `failed` turned out to have no key behind it, or ''
       * when this organization has nothing else to offer. The list is fetched
       * here only when the cache answered earlier, since such a run has never
       * seen one.
       */
      const insteadOf = async (failed: string): Promise<string> => {
        unusable = [...unusable, failed];
        if (!listed.length) listed = await listModels(creds, apiBases());
        const next = pickModel(listed, unusable);
        await saveSettings({ model: next, preference, unusable });
        return next;
      };
      // The panel resolved the tab; re-check it because the user can switch
      // tabs between submitting and the run starting.
      const tab = await chrome.tabs.get(tabId).catch(() => null);
      if (!tab || !injectable(tab.url)) {
        // Two different refusals, and the http/https wording is simply untrue
        // for the Web Store — it IS https, Chrome just forbids it.
        send({
          type: 'error',
          message: blockedByBrowser(tab?.url)
            ? translate('noScriptablePage')
            : translate('noActiveTab', tab?.url ?? ''),
        });
        return;
      }
      // Real input for the whole run: Chrome shows its debug bar on the tab
      // until the detach in `finally`.
      try {
        await attach(tabId);
      } catch {
        send({ type: 'error', message: translate('errorRealClicksBusy') });
        return;
      }
      stopWatching = onDetach(tabId, () => {
        lostRealInput = true;
        controller?.abort();
      });
      // Stop can land anywhere above — reading the settings, resolving the
      // tab, attaching the debugger — and nothing up to here looks at the
      // signal, so the run would go on to mark a page the user has already
      // finished with. The `finally` detaches what was attached.
      if (controllerForRun.signal.aborted) return;
      // Up alongside Chrome's own debug bar, and down in the `finally` below:
      // between the two the user can see on the page itself which tab is
      // being driven, what it is doing, and how to end it.
      drivenTab = tabId;
      hud = startHud(tabId, goal);
      /**
       * Models this run has found it cannot call. A list that advertises a
       * provider with no key behind it is the ordinary shape of a
       * half-configured organization, and calling it is the only way to find
       * out — so the run moves to the next model rather than ending on an
       * error the user can do nothing about.
       */
      const tried: string[] = [];
      let result: Awaited<ReturnType<typeof runAgent>>;
      for (;;) {
        const withPicture = wantsPicture(model);
        const { tools, snapshot, picture } = createBrowserTools({
          tabId,
          confirm,
          log: (entry) =>
            send({ type: 'log', text: logLine(entry), ok: entry.ok }),
          withPicture,
          real: realInput(tabId),
          signal: controller.signal,
          hud,
        });
        // The run's first sign of life. Reading the page and then waiting for
        // the model's first token is the longest stretch of a run with nothing to
        // show, and a message on the port is also what resets the worker's idle
        // timer while it waits.
        if (!tried.length)
          send({
            type: 'log',
            text: logLine({
              tool: 'read_page',
              target: new URL(tab.url).host,
              ok: true,
            }),
            ok: true,
          });
        const page = await snapshot();
        try {
          result = await runAgent({
            model: buildModel({
              base: completionsBase(),
              model,
              ...creds,
            }),
            messages: [
              ...history,
              { role: 'user', content: userTurn(goal, page.text) },
            ],
            tools,
            signal: controller.signal,
            language: await userLanguage(),
            picture,
            positions: withPicture,
            // A refused call is a row in the action list, like every action;
            // only a failed model call ends the turn.
            onEvent: (event) => {
              // A model with no key behind it is about to be swapped for the
              // next one, so the user never sees the platform's wording for it.
              if (
                event.type === 'error' &&
                MISSING_CREDENTIAL.test(event.message)
              )
                return;
              if (event.type === 'error')
                send({ type: 'error', message: describeRunError(event) });
              else if (event.type === 'tool-error')
                send({
                  type: 'log',
                  text: logLine({
                    tool: event.toolName,
                    target: '',
                    ok: false,
                  }),
                  ok: false,
                });
              else send({ type: 'event', event });
            },
          });
          break;
        } catch (err) {
          if (!isMissingCredential(err)) throw err;
          tried.push(model);
          const next = await insteadOf(model);
          if (!next) {
            send({ type: 'error', message: translate('errorModelNoKey') });
            return;
          }
          model = next;
        }
      }
      history = pruneOldSnapshots(result.messages);
      if (lostRealInput) {
        send({ type: 'error', message: translate('errorRealClicksOff') });
        return;
      }
      send({
        type: 'done',
        text: result.text,
        note: stopNote(result.stoppedBy),
      });
    } catch (err) {
      send({ type: 'error', message: message(err) });
    } finally {
      stopWatching?.();
      // Ends what the run left going, like a page read waiting to try again.
      controller.abort();
      // Never conditional on how the run ended: an overlay left behind would
      // tell the user their page is still being driven when it is not.
      await hud?.stop();
      drivenTab = null;
      await detach(tabId);
      controller = null;
    }
  };

  /**
   * Recording is not a run: nothing drives the page, so there is no debugger,
   * no model and no abort — only a watcher in every frame and a tally of what
   * the person did.
   */
  let recording: Recording | null = null;
  /** Every tab the recording has followed, so each gets a watcher and a cleanup. */
  const recordedTabs = new Set<number>();
  let stopWatchingTabs: (() => void) | undefined;

  const watch = async (tabId: number) => {
    try {
      await chrome.scripting.executeScript({
        target: { tabId, allFrames: true },
        func: watchPage,
        args: [SECRET_FIELDS],
      });
    } catch {
      // A frame that cannot be injected into is one the recording misses;
      // the others still report.
    }
  };

  const onRecorderStep = (
    message: unknown,
    sender: chrome.runtime.MessageSender,
  ): void => {
    const frame = message as { type?: string; step?: RecordedEvent } | null;
    if (frame?.type !== RECORDER_STEP || !frame.step) return;
    if (sender.id !== chrome.runtime.id) return;
    const from = sender.tab?.id;
    if (!recording || from === undefined || !recordedTabs.has(from)) return;
    recording.add(frame.step, Date.now());
    send({ type: 'recording', steps: recording.steps().length });
  };

  const follow = async (tabId: number) => {
    const tab = await chrome.tabs.get(tabId).catch(() => null);
    if (!tab || !injectable(tab.url) || !recording) return;
    recordedTabs.add(tabId);
    recording.switchedTo(
      { id: tabId, title: tab.title, url: tab.url },
      Date.now(),
    );
    await watch(tabId);
    send({ type: 'recording', steps: recording.steps().length });
  };

  const startRecording = async (tabId: number) => {
    const tab = await chrome.tabs.get(tabId).catch(() => null);
    if (!tab || !injectable(tab.url)) {
      send({
        type: 'error',
        message: blockedByBrowser(tab?.url)
          ? translate('noScriptablePage')
          : translate('noActiveTab', tab?.url ?? ''),
      });
      return;
    }
    recording = new Recording();
    chrome.runtime.onMessage.addListener(onRecorderStep);
    await follow(tabId);

    // A watcher dies with its page, so every navigation gets a new one; and a
    // workflow may move between tabs, so the recording follows whichever is in
    // front. A tab it cannot watch is simply not followed.
    const onUpdated = (
      updatedTabId: number,
      change: { url?: string; status?: string },
    ) => {
      if (!recording || !recordedTabs.has(updatedTabId)) return;
      if (change.url) recording.navigated(change.url, Date.now());
      if (change.status === 'complete') void watch(updatedTabId);
    };
    const onActivated = ({ tabId: activeTab }: { tabId: number }) => {
      if (!recording) return;
      void follow(activeTab);
    };
    chrome.tabs.onUpdated.addListener(onUpdated);
    chrome.tabs.onActivated.addListener(onActivated);
    stopWatchingTabs = () => {
      chrome.tabs.onUpdated.removeListener(onUpdated);
      chrome.tabs.onActivated.removeListener(onActivated);
    };
  };

  const stopRecording = async () => {
    if (!recording) return;
    const steps = recording.steps();
    recording = null;
    stopWatchingTabs?.();
    stopWatchingTabs = undefined;
    chrome.runtime.onMessage.removeListener(onRecorderStep);
    for (const tabId of recordedTabs) {
      await chrome.scripting
        .executeScript({
          target: { tabId, allFrames: true },
          func: unwatchPage,
        })
        .catch(() => undefined);
    }
    recordedTabs.clear();
    send({ type: 'recorded', steps });
  };

  /**
   * What this worker can run, in `client_tools` shape. Built from the same
   * tool set a run uses, so a published schema cannot drift from the tool
   * behind it. Nothing is executed here — the context only carries the names
   * and schemas.
   */
  const listTools = (tabId: number) => {
    const { tools } = createBrowserTools({
      tabId,
      confirm,
      log: () => undefined,
      withPicture: false,
      real: realInput(tabId),
      signal: new AbortController().signal,
      hud: undefined,
    });
    send({ type: 'tools', definitions: toClientToolDefinitions(tools) });
  };

  /**
   * The page takes one action at a time, in the order they were made. A local
   * run gets that from the one tool set it builds, whose own queue serialises
   * the step's calls; here each call builds its own, so without this two calls
   * the agent made together would act on the page at once.
   *
   * The queue always advances. A body that cannot settle — a confirmation
   * nobody answers, an `executeScript` behind the page's own `alert()` — would
   * otherwise hold every later call in the session behind it, which is worse
   * than the one stranded call it replaced.
   */
  let pageQueue: Promise<unknown> = Promise.resolve();
  /** The panel closed. Whatever is still queued must not touch the page. */
  let closed = false;
  /**
   * Calls are numbered as they arrive, and what is given up on is named by the
   * number rather than the moment: a call still queued when its turn was
   * abandoned belongs to a step that is over, while one the agent makes after
   * being told of the failure has a higher number and must run — even in the
   * same turn, and even from an app that sends no turn at all.
   */
  let nextSeq = 0;
  let queueDepth = 0;
  /** Every call up to here is refused whatever its turn: Stop, or the panel closing. */
  let stoppedThrough = -1;
  /** Per turn, the last call number the agent has stopped waiting on. */
  const abandonedThrough = new Map<string, number>();

  const inOrder = (
    fn: () => Promise<void>,
    deadline: number,
  ): Promise<void> => {
    const run = pageQueue.then(
      () =>
        new Promise<void>((resolve) => {
          // Sized here, not at arrival: waiting its whole deadline again at
          // the front would hold the session for twice as long as the agent.
          const timer = setTimeout(resolve, Math.max(0, deadline - Date.now()));
          const done = () => {
            clearTimeout(timer);
            resolve();
          };
          void fn().then(done, done);
        }),
    );
    pageQueue = run.catch(() => undefined);
    return run;
  };

  /**
   * Every client-tool call still running, so a stop reaches the confirmation
   * one of them is waiting on. Never the local run's `controller`: that one is
   * nulled by `run`'s own `finally`, and sharing it refused every later run on
   * this port with "a run is already going".
   */
  const liveCalls = new Map<string, AbortController>();

  /**
   * One tool set for a turn, not one per call.
   *
   * A fresh set starts with no snapshot, and the numbering a `read_page` left
   * behind is what a later click resolves against — and what decides whether
   * it needs confirming at all: `needsConfirm('click', undefined)` is false,
   * so every risky click went through unasked. It is also why elements inside
   * iframes could not be reached.
   *
   * The debugger is attached for the set's life, because the real clicks and
   * all typing go through it, and its session is what keeps this worker alive
   * while a confirmation waits.
   */
  let session: {
    turn: string;
    tabId: number;
    tools: ToolSet;
    abort: AbortController;
    hud: Hud;
    stopWatching: () => void;
  } | null = null;

  /**
   * How long a turn's tool set is kept once its calls stop arriving. Long
   * enough for the next call of the same turn — the agent is thinking, or
   * waiting on a confirmation — and short enough that the tab does not keep
   * Chrome's debug bar and the overlay for a turn that is over.
   */
  const SESSION_IDLE_MS = 90_000;
  let idleTimer: ReturnType<typeof setTimeout> | undefined;

  const idleRelease = () => {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => void endSession(), SESSION_IDLE_MS);
  };

  const endSession = async () => {
    clearTimeout(idleTimer);
    if (!session) return;
    const ending = session;
    session = null;
    ending.abort.abort();
    ending.stopWatching();
    await ending.hud.stop();
    await detach(ending.tabId);
    drivenTab = null;
  };

  /** The set for this turn and tab, reusing it while both hold. */
  const sessionFor = async (turn: string, tabId: number) => {
    clearTimeout(idleTimer);
    if (session && session.turn === turn && session.tabId === tabId)
      return session;
    await endSession();
    await attach(tabId);
    const abort = new AbortController();
    const stopWatching = onDetach(tabId, () => {
      // The user closed Chrome's bar or opened DevTools: the calls cannot act
      // any more, and must not wait out their deadlines pretending otherwise.
      abort.abort();
      for (const live of liveCalls.values()) live.abort();
    });
    const hud = startHud(tabId);
    drivenTab = tabId;
    const { tools } = createBrowserTools({
      tabId,
      confirm,
      log: (entry) => send({ type: 'log', text: logLine(entry), ok: entry.ok }),
      withPicture: false,
      real: realInput(tabId),
      signal: abort.signal,
      hud,
    });
    session = { turn, tabId, tools, abort, hud, stopWatching };
    return session;
  };

  /**
   * One tool the platform agent called, run against the page.
   *
   * Same `createBrowserTools` context as a local run, so confirmations, the
   * action log and the HUD behave identically — the only difference is who
   * decided to call it. Always answers: the agent waits on every call, and an
   * unanswered one stalls the turn until its timeout.
   */
  const runOneTool = (
    callId: string,
    generationId: string,
    timeoutSeconds: number,
    postedAt: number,
    name: string,
    args: Record<string, unknown>,
    tabId: number,
    auto: boolean,
  ) => {
    // From when the app posted it, not from when it arrived: the relay can
    // hold a call for seconds, and starting the clock here would hand it a
    // whole budget the agent has already waited through. Same browser, so the
    // same clock; an app that sends none falls back to arrival.
    const budget =
      timeoutSeconds > 0 ? timeoutSeconds * 1000 : DEFAULT_CALL_DEADLINE_MS;
    const deadline = (postedAt > 0 ? postedAt : Date.now()) + budget;
    let answered = false;
    const answer = (ok: boolean, output: string) => {
      if (answered) return;
      answered = true;
      send({ type: 'tool:result', callId, ok, output });
    };

    const seq = nextSeq++;
    queueDepth += 1;
    return inOrder(async () => {
      // Acting now would drive the page for a step that is over.
      if (
        closed ||
        seq <= stoppedThrough ||
        seq <= (abandonedThrough.get(generationId) ?? -1) ||
        Date.now() >= deadline
      ) {
        answer(false, translate('errorToolTooLate'));
        return;
      }
      const abort = new AbortController();
      liveCalls.set(callId, abort);
      const expiry = setTimeout(() => abort.abort(), deadline - Date.now());
      runningCall = { auto };

      let tools: ToolSet;
      try {
        ({ tools } = await sessionFor(generationId, tabId));
      } catch {
        // Chrome refuses a second debugger on the tab, or the tab is gone.
        // Without it the real clicks and all typing cannot run at all — and
        // the agent relays this, so it must not tell someone with no developer
        // tools open to close them.
        clearTimeout(expiry);
        liveCalls.delete(callId);
        runningCall = null;
        answer(false, translate('errorTabUnavailable'));
        return;
      }

      try {
        const output = await runClientTool(
          tools,
          { id: callId, name, arguments: args, generation_id: generationId },
          // Without this the tools hand `undefined` to `confirm`, whose only
          // other way out is an answer from the panel.
          { abortSignal: abort.signal },
        );
        answer(
          true,
          typeof output === 'string' ? output : JSON.stringify(output),
        );
      } catch (err) {
        answer(false, message(err));
      } finally {
        clearTimeout(expiry);
        liveCalls.delete(callId);
        runningCall = null;
      }
    }, deadline)
      .then(() => {
        if (answered) return;
        // The queue gave up on it. The call may still be running, but the
        // agent is owed an answer either way — and so is everything of this
        // turn already queued behind it, which the hang has outlived. A call
        // the agent makes after this answer is numbered higher and still runs.
        //
        // An app that sends no turn gives every call the same empty one, so a
        // new turn's calls that arrived during the hang are refused with the
        // dead turn's. They are told so and can be made again, where running
        // them would have driven the page for a turn nobody was watching —
        // and only the app sending its turn can tell the two apart.
        abandonedThrough.set(generationId, nextSeq - 1);
        answer(false, translate('errorToolNoAnswer'));
      })
      .finally(() => {
        if ((queueDepth -= 1) > 0) return;
        // Nothing is queued, so nothing can still match: the only thing these
        // hold is a decision about calls that have all been answered.
        abandonedThrough.clear();
        // The session stays: the next call of this turn resolves its element
        // numbers against the snapshot this one left behind. A turn has no end
        // signal, so an idle stretch is what releases the tab.
        idleRelease();
      });
  };

  port.onMessage.addListener((inbound: InboundMessage) => {
    switch (inbound.type) {
      case 'run':
        void run(inbound.goal, inbound.creds, inbound.tabId, inbound.auto);
        break;
      case 'stop':
        controller?.abort();
        void endSession();
        // Everything queued right now, whatever turn it claims — an app that
        // sends none would otherwise keep driving the page after Stop.
        stoppedThrough = nextSeq - 1;
        for (const abort of liveCalls.values()) abort.abort();
        break;
      case 'confirm':
        pending.get(inbound.id)?.(inbound.ok === true);
        break;
      case 'tools:list':
        listTools(inbound.tabId);
        break;
      case 'tool:run':
        void runOneTool(
          inbound.callId,
          inbound.generationId,
          inbound.timeoutSeconds,
          inbound.postedAt,
          inbound.name,
          inbound.arguments,
          inbound.tabId,
          inbound.auto,
        );
        break;
      case 'record:start':
        void startRecording(inbound.tabId);
        break;
      case 'record:stop':
        void stopRecording();
        break;
    }
  });

  // Closing the panel drops the port, which both ends the run and lets the
  // worker be torn down; leaving the abort out would strand the loop.
  port.onDisconnect.addListener(() => {
    // Nothing still queued has a controller yet, and the panel is gone — a
    // call that started now would click and type on a page nobody is watching.
    closed = true;
    for (const abort of liveCalls.values()) abort.abort();
    void endSession();
    chrome.runtime.onMessage.removeListener(onStopFromPage);
    chrome.runtime.onMessage.removeListener(onRecorderStep);
    stopWatchingTabs?.();
    controller?.abort();
    for (const settle of [...pending.values()]) settle(false);
  });
}

export function registerBrowsePort(): void {
  chrome.runtime.onConnect.addListener((port) => {
    if (port.name === BROWSE_PORT) handleBrowsePort(port);
  });
}
