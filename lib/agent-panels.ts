/**
 * Which agents a person has open beside the one in the URL.
 *
 * The agent in the URL is the main window: always leftmost, never closed, and
 * the only one the address bar names. Everything else is a panel.
 *
 * Only the open set lives here. Conversations do not: the app already keeps a
 * session per `tenant:mentor` in `LOCAL_STORAGE_KEYS.SESSION_ID`, so an agent
 * carries its conversation wherever it is shown. That is why maximising needs
 * no session bookkeeping — the URL changes, and each side reads the session its
 * agent already had.
 */
import { LOCAL_STORAGE_KEYS, QUERY_PARAMS } from '@/lib/constants';
import { isInIframe } from '@/lib/utils';

/** How many panels may sit beside the main window at once. */
export const MAX_PANELS = 3;

const STORAGE_KEY = 'agent_panels';

export interface AgentPanel {
  /** The agent's unique id — the same value the URL carries for the main window. */
  mentorId: string;
  /** Shown in the title bar and the dock before the agent's own name arrives. */
  name?: string;
  /** The agent's picture. Its initial stands in until this loads, or for good. */
  image?: string;
  /** Collapsed to the dock by the person. The conversation stays open. */
  minimized: boolean;
  /**
   * Bumped each time this panel is asked for, deciding which of the open
   * panels get the slots a narrow window leaves. Not a time: a counter, so a
   * saved row restores the same way it looked.
   */
  shownAt?: number;
}

/** An agent being opened, as the picker knows it. */
export interface AgentChoice {
  mentorId: string;
  name?: string;
  image?: string;
}

/** The open panels for every platform, so switching platform keeps each one's. */
type PanelStore = Record<string, AgentPanel[]>;

function readStore(): PanelStore {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
      return {};
    return parsed as PanelStore;
  } catch {
    // A corrupt value must not take the chat down with it.
    return {};
  }
}

function writeStore(store: PanelStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Full or blocked storage loses the arrangement, never the conversation.
  }
}

function clean(panels: unknown, mainMentorId: string): AgentPanel[] {
  if (!Array.isArray(panels)) return [];
  const seen = new Set<string>([mainMentorId]);
  const out: AgentPanel[] = [];
  for (const entry of panels) {
    const panel = entry as Partial<AgentPanel> | null;
    const mentorId = panel?.mentorId;
    // One panel per agent: the same agent twice would be two views of one
    // conversation, since the session is keyed by agent.
    if (typeof mentorId !== 'string' || !mentorId || seen.has(mentorId))
      continue;
    seen.add(mentorId);
    out.push({
      mentorId,
      name: typeof panel?.name === 'string' ? panel.name : undefined,
      image: typeof panel?.image === 'string' ? panel.image : undefined,
      minimized: panel?.minimized === true,
      shownAt:
        typeof panel?.shownAt === 'number' && Number.isFinite(panel.shownAt)
          ? panel.shownAt
          : undefined,
    });
    if (out.length === MAX_PANELS) break;
  }
  return out;
}

/** The panels open beside `mainMentorId`, never including it. */
export function readPanels(
  tenantKey: string,
  mainMentorId: string,
): AgentPanel[] {
  if (!tenantKey || !mainMentorId) return [];
  return clean(readStore()[tenantKey], mainMentorId);
}

export function writePanels(
  tenantKey: string,
  mainMentorId: string,
  panels: AgentPanel[],
): AgentPanel[] {
  if (!tenantKey || !mainMentorId) return [];
  const cleaned = clean(panels, mainMentorId);
  const store = readStore();
  store[tenantKey] = cleaned;
  writeStore(store);
  return cleaned;
}

/** Whether another agent can still be opened beside the main window. */
export function canAddPanel(panels: AgentPanel[]): boolean {
  return panels.length < MAX_PANELS;
}

export function addPanel(
  panels: AgentPanel[],
  agent: AgentChoice,
): AgentPanel[] {
  const { mentorId, name, image } = agent;
  if (!mentorId) return panels;
  if (panels.some((p) => p.mentorId === mentorId)) {
    // Already open — restore it rather than refusing or duplicating.
    return panels.map((p) =>
      p.mentorId === mentorId ? { ...p, minimized: false } : p,
    );
  }
  if (!canAddPanel(panels)) return panels;
  return [...panels, { mentorId, name, image, minimized: false }];
}

export function removePanel(
  panels: AgentPanel[],
  mentorId: string,
): AgentPanel[] {
  return panels.filter((p) => p.mentorId !== mentorId);
}

export function setMinimized(
  panels: AgentPanel[],
  mentorId: string,
  minimized: boolean,
): AgentPanel[] {
  return panels.map((p) => (p.mentorId === mentorId ? { ...p, minimized } : p));
}

/** Brings an agent on screen, raising it above the others to make room. */
export function showPanel(
  panels: AgentPanel[],
  mentorId: string,
  capacity: number,
): AgentPanel[] {
  const index = panels.findIndex((p) => p.mentorId === mentorId);
  if (index < 0 || capacity <= 0) return panels;

  // Order is never changed, and nobody else's flags are touched. Panels are
  // keyed by agent, so moving one in the array moves its DOM node — and moving
  // an `<iframe>` reloads it, which would reload the conversations of the
  // panels left on screen. Asking for this one only raises it above the
  // others: whoever it pushes off the row keeps `minimized: false`, so
  // widening the window brings them straight back. Parking a panel is the
  // person's own decision, never a side effect of showing another.
  const cleared = panels.map((p) =>
    p.mentorId === mentorId ? { ...p, minimized: false } : p,
  );
  // Raised only when it has to be. A panel opened into a row with room to
  // spare never jumps the queue, so narrowing the window still keeps the
  // leftmost panels rather than reshuffling which one survives.
  if (visiblePanels(cleared, capacity).some((p) => p.mentorId === mentorId)) {
    return cleared;
  }
  const top = cleared.reduce((n, p) => Math.max(n, p.shownAt ?? 0), 0);
  return cleared.map((p) =>
    p.mentorId === mentorId ? { ...p, shownAt: top + 1 } : p,
  );
}

/**
 * The panels a window this wide shows, in the row's own order.
 *
 * One rule, used by the row and by `showPanel`, so the two cannot disagree
 * about what is already on screen.
 */
export function visiblePanels(
  panels: AgentPanel[],
  capacity: number,
): AgentPanel[] {
  const room = Math.max(0, capacity);
  // Equal `shownAt` keeps the row's own order, which is what a window wide
  // enough for everything shows.
  const wanted = new Set(
    panels
      .filter((p) => !p.minimized)
      .sort((a, b) => (b.shownAt ?? 0) - (a.shownAt ?? 0))
      .slice(0, room)
      .map((p) => p.mentorId),
  );
  return panels.filter((p) => wanted.has(p.mentorId));
}

/**
 * Maximising a panel: it takes the main window, and the agent that held it
 * takes the panel's place — in the panel's position, so the row does not
 * reshuffle under the person who clicked.
 *
 * Returns the panels for the NEW main window. The caller navigates to
 * `nextMainMentorId`; this does not route.
 */
export function maximizePanel(
  panels: AgentPanel[],
  mentorId: string,
  main: AgentChoice,
): { nextMainMentorId: string; panels: AgentPanel[] } | null {
  const index = panels.findIndex((p) => p.mentorId === mentorId);
  if (index < 0 || !main.mentorId || mentorId === main.mentorId) return null;
  const next = [...panels];
  const top = panels.reduce((n, p) => Math.max(n, p.shownAt ?? 0), 0);
  next[index] = {
    mentorId: main.mentorId,
    name: main.name,
    image: main.image,
    minimized: false,
    // Raised above the row, not merely given the clicked panel's standing: the
    // agent arriving here was the main window a moment ago, and on a phone
    // nothing raised the clicked panel either (`showPanel` returns early with
    // no slots), so inheriting would leave it beaten by a staler panel once
    // the window widens.
    shownAt: top + 1,
  };
  return { nextMainMentorId: mentorId, panels: next };
}

/**
 * The address a panel is rendered from — the app's own chat, embedded.
 *
 * Embedded rather than a second `<Chat>` in this page because the SDK chat
 * reads its session from one place in the store: two of them here would share
 * a conversation. A frame carries its own store, and the app already gives a
 * same-origin frame its own session map, so each panel keeps its own thread.
 */
export const PANEL_PARAM = QUERY_PARAMS.AGENT_PANEL;

/**
 * The `name` the parent gives a panel's frame.
 *
 * `window.name` belongs to the frame, not the document: it is set before the
 * first load, survives every same-origin navigation inside that frame —
 * including the hard `location.href` resets that wipe the query string — and
 * no sibling frame can read it. The query parameter alone could not do this
 * job: carrying it through a reset meant storing it, and the only store that
 * survives one is `sessionStorage`, which the whole tab shares.
 */
export const PANEL_FRAME_NAME = 'ibl-agent-panel';

export function panelSrc(tenantKey: string, mentorId: string): string {
  // `embed` strips the app chrome a panel has no room for; `agent-panel` says
  // which kind of embed this is, so the app inside can tell it is a panel —
  // it must not offer its own close (the panel's title bar has one) and must
  // not open panels of its own.
  const params = new URLSearchParams({ embed: 'true', [PANEL_PARAM]: 'true' });
  return `/platform/${encodeURIComponent(tenantKey)}/${encodeURIComponent(
    mentorId,
  )}?${params.toString()}`;
}

/**
 * Moves two agents' conversations across the two session maps as they swap
 * places between the main window and a panel.
 *
 * The app keeps a frame's sessions under `session_id:framed` and a top-level
 * page's under `session_id`, so that a same-origin frame and its host do not
 * fight over one conversation. That is right while each agent stays put — and
 * it is exactly what breaks a swap: the agent arriving in the main window
 * looks in the map it was never written to, finds nothing, and starts a new
 * chat. So does the one going the other way, so maximizing lost BOTH
 * conversations.
 *
 * Call before routing. Missing entries are skipped rather than invented: an
 * agent with no conversation yet simply has none to carry.
 */
export function swapStoredSessions(
  tenantKey: string,
  intoMain: string,
  intoPanel: string,
): void {
  if (typeof window === 'undefined' || !tenantKey) return;
  try {
    const read = (key: string): Record<string, string> => {
      const raw = window.localStorage.getItem(key);
      if (!raw) return {};
      const parsed: unknown = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, string>)
        : {};
    };
    const top = read(TOP_SESSION_KEY);
    const framed = read(FRAMED_SESSION_KEY);
    const arriving = `${tenantKey}:${intoMain}`;
    const leaving = `${tenantKey}:${intoPanel}`;

    const fromPanel = framed[arriving];
    const fromMain = top[leaving];
    if (fromPanel === undefined && fromMain === undefined) return;

    if (fromPanel !== undefined) {
      top[arriving] = fromPanel;
      delete framed[arriving];
    }
    if (fromMain !== undefined) {
      framed[leaving] = fromMain;
      delete top[leaving];
    }
    window.localStorage.setItem(TOP_SESSION_KEY, JSON.stringify(top));
    window.localStorage.setItem(FRAMED_SESSION_KEY, JSON.stringify(framed));
  } catch {
    // Losing the move costs the two conversations, never the swap itself.
  }
}

/**
 * Whether this document is an agent panel's own frame.
 *
 * A panel is same-origin inside the person's signed-in page, so anything the
 * app runs for "an embed" runs here with their tokens and their main window
 * in reach. Callers outside React use this; `agent-panel=true` is on the
 * frame's URL from the moment it loads.
 */
export function isAgentPanelFrame(): boolean {
  if (typeof window === 'undefined') return false;
  // A panel is a frame. Saying so here keeps a top-level page that inherited
  // the marker from somewhere out of panel mode — `redirect-to` is origin-wide
  // localStorage and holds whole URLs, so a sign-in in another tab can send a
  // top-level window to a panel's address.
  if (!isInIframe()) return false;
  if (window.name === PANEL_FRAME_NAME) return true;
  try {
    return (
      new URLSearchParams(window.location.search).get(PANEL_PARAM) === 'true'
    );
  } catch {
    // A URL we cannot parse is not a panel.
    return false;
  }
}

/** Guards the one case that would make two panels share a conversation. */
export function sharesSessionWith(
  mentorId: string,
  mainMentorId: string,
): boolean {
  return Boolean(mentorId) && mentorId === mainMentorId;
}

/**
 * How many panels a window this wide can show beside the main window.
 *
 * The main window keeps the wider share: it is the agent the URL names and the
 * one being read. Below `NARROWEST` nothing is shown beside it — a chat
 * squeezed into a third of a phone is worse than one in the dock.
 */
export const MAIN_MIN_WIDTH = 440;
export const PANEL_MIN_WIDTH = 380;
export const NARROWEST = 768;

export function capacityFor(width: number): number {
  if (!Number.isFinite(width) || width < NARROWEST) return 0;
  const room = Math.floor((width - MAIN_MIN_WIDTH) / PANEL_MIN_WIDTH);
  return Math.max(0, Math.min(MAX_PANELS, room));
}

/**
 * The two maps `sessionIdStorageKey()` chooses between. Named here rather than
 * read from it because this code must reach BOTH, whichever one it is in.
 */
export const TOP_SESSION_KEY = 'session_id';
export const FRAMED_SESSION_KEY = 'session_id:framed';

/** Exported for the tests that pin the storage contract. */
export const PANEL_STORAGE_KEY = STORAGE_KEY;
export const SESSION_STORAGE_KEY = LOCAL_STORAGE_KEYS.SESSION_ID;
