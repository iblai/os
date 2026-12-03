// The port protocol between the panel and the service worker. Its own module so
// that importing the message types does not pull in either side's module-level
// side effects (the worker registers listeners as soon as it is evaluated).
import type { Credentials, AgentEvent } from './agent';
import type { RecordedStep } from './recorder';
import type { ClientToolDefinition } from './client-tools';

/** The port name the panel connects on; anything else is ignored. */
export const BROWSE_PORT = 'browse';

export type InboundMessage =
  | {
      type: 'run';
      goal: string;
      creds: Credentials;
      tabId: number;
      /** Approvals = Automatic: act without raising a confirmation. */
      auto: boolean;
    }
  | { type: 'stop' }
  | { type: 'record:start'; tabId: number }
  | { type: 'record:stop' }
  | { type: 'confirm'; id: number; ok: boolean }
  /**
   * Run one tool the platform agent asked for. Unlike `run`, no agent loop is
   * involved: the agent is on the other end of the app's chat socket, and this
   * worker only executes, because it alone has `chrome.scripting`.
   */
  /** What tools this worker can run, for the app to publish to the agent. */
  | { type: 'tools:list'; tabId: number }
  | {
      type: 'tool:run';
      callId: string;
      /** The turn the agent made this call in; '' from an app that omits it. */
      generationId: string;
      /** Seconds the agent will wait for it; 0 from an app that omits it. */
      timeoutSeconds: number;
      /** When that wait started, by this browser's clock; 0 if not sent. */
      postedAt: number;
      name: string;
      arguments: Record<string, unknown>;
      tabId: number;
      /** Approvals = Automatic: act without raising a confirmation. */
      auto: boolean;
    };

export type OutboundMessage =
  /** The panel accepted a run and opened the port — the app's first sign of life. */
  | { type: 'ack' }
  | { type: 'event'; event: AgentEvent }
  | { type: 'log'; text: string; ok: boolean }
  | { type: 'confirm'; id: number; description: string }
  | { type: 'done'; text: string; note?: string }
  | { type: 'error'; message: string }
  /**
   * The worker this panel was relaying to is gone, so nothing it was asked for
   * will ever be answered. Its own frame rather than an `error`, which the
   * panel also sends on a LIVE port — a recording that cannot start, say — and
   * which must not be read as every call being lost.
   */
  | { type: 'worker:gone'; message: string }
  /** How much the recording holds so far, for the panel's own row. */
  | { type: 'recording'; steps: number }
  | { type: 'recorded'; steps: RecordedStep[] }
  /** Answers `tools:list` with definitions in `client_tools` shape. */
  | { type: 'tools'; definitions: ClientToolDefinition[] }
  /** Answers exactly one `tool:run`. `ok: false` carries the reason as output. */
  | { type: 'tool:result'; callId: string; ok: boolean; output: string };
