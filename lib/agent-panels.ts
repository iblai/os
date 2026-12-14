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
import { LOCAL_STORAGE_KEYS } from '@/lib/constants';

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
  /** Collapsed to the dock. The conversation stays open. */
  minimized: boolean;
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
  next[index] = {
    mentorId: main.mentorId,
    name: main.name,
    image: main.image,
    minimized: false,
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
export const PANEL_PARAM = 'agent-panel';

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

/** Exported for the tests that pin the storage contract. */
export const PANEL_STORAGE_KEY = STORAGE_KEY;
export const SESSION_STORAGE_KEY = LOCAL_STORAGE_KEYS.SESSION_ID;
