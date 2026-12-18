import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  MAX_PANELS,
  PANEL_STORAGE_KEY,
  addPanel,
  canAddPanel,
  maximizePanel,
  panelSrc,
  readPanels,
  removePanel,
  setMinimized,
  sharesSessionWith,
  writePanels,
  showPanel,
  visiblePanels,
  swapStoredSessions,
  TOP_SESSION_KEY,
  FRAMED_SESSION_KEY,
  isAgentPanelFrame,
  PANEL_FRAME_NAME,
  PANEL_PARAM,
  capacityFor,
  MAIN_MIN_WIDTH,
  PANEL_MIN_WIDTH,
  NARROWEST,
  type AgentPanel,
} from '@/lib/agent-panels';
import {
  EMBED_CONTEXT_KEYS,
  embedContextQuery,
  isEmbedMode,
  persistEmbedContextFromUrl,
} from '@/lib/embed-context';

const MAIN = 'main-agent';
const panel = (mentorId: string, minimized = false): AgentPanel => ({
  mentorId,
  minimized,
});

describe('agent panels storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts with nothing open', () => {
    expect(readPanels('acme', MAIN)).toStrictEqual([]);
  });

  it('keeps each platform its own panels', () => {
    writePanels('acme', MAIN, [panel('a')]);
    writePanels('other', MAIN, [panel('b')]);
    expect(readPanels('acme', MAIN).map((p) => p.mentorId)).toStrictEqual([
      'a',
    ]);
    expect(readPanels('other', MAIN).map((p) => p.mentorId)).toStrictEqual([
      'b',
    ]);
  });

  // The agent in the URL is the main window. A panel for it would be a second
  // view of one conversation, because the session is keyed by agent.
  it('never keeps a panel for the agent in the URL', () => {
    writePanels('acme', MAIN, [panel('a'), panel(MAIN), panel('b')]);
    expect(readPanels('acme', MAIN).map((p) => p.mentorId)).toStrictEqual([
      'a',
      'b',
    ]);
  });

  it('drops a repeated agent rather than opening it twice', () => {
    writePanels('acme', MAIN, [panel('a'), panel('a')]);
    expect(readPanels('acme', MAIN)).toHaveLength(1);
  });

  it('stops at the panel limit', () => {
    writePanels(
      'acme',
      MAIN,
      ['a', 'b', 'c', 'd', 'e'].map((id) => panel(id)),
    );
    expect(readPanels('acme', MAIN)).toHaveLength(MAX_PANELS);
  });

  it('survives a corrupt value instead of taking the chat down', () => {
    localStorage.setItem(PANEL_STORAGE_KEY, '{not json');
    expect(readPanels('acme', MAIN)).toStrictEqual([]);
    localStorage.setItem(PANEL_STORAGE_KEY, '"a string"');
    expect(readPanels('acme', MAIN)).toStrictEqual([]);
    localStorage.setItem(PANEL_STORAGE_KEY, JSON.stringify({ acme: 'nope' }));
    expect(readPanels('acme', MAIN)).toStrictEqual([]);
  });

  it('ignores entries with no agent', () => {
    localStorage.setItem(
      PANEL_STORAGE_KEY,
      JSON.stringify({ acme: [{ minimized: true }, { mentorId: '' }, null] }),
    );
    expect(readPanels('acme', MAIN)).toStrictEqual([]);
  });

  it('keeps working when storage refuses to write', () => {
    const setItem = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('quota');
      });
    expect(() => writePanels('acme', MAIN, [panel('a')])).not.toThrow();
    setItem.mockRestore();
  });

  it('asks for nothing without a platform or a main agent', () => {
    expect(readPanels('', MAIN)).toStrictEqual([]);
    expect(readPanels('acme', '')).toStrictEqual([]);
    expect(writePanels('', MAIN, [panel('a')])).toStrictEqual([]);
  });
});

describe('opening and closing', () => {
  it('adds an agent to the end', () => {
    expect(
      addPanel([panel('a')], { mentorId: 'b' }).map((p) => p.mentorId),
    ).toStrictEqual(['a', 'b']);
  });

  it('restores an agent that is already open rather than duplicating it', () => {
    const next = addPanel([panel('a', true)], { mentorId: 'a' });
    expect(next).toHaveLength(1);
    expect(next[0].minimized).toBe(false);
  });

  it('refuses a new agent past the limit, and says so beforehand', () => {
    const full = ['a', 'b', 'c'].map((id) => panel(id));
    expect(canAddPanel(full)).toBe(false);
    expect(addPanel(full, { mentorId: 'd' })).toStrictEqual(full);
  });

  it('keeps the agent’s picture so the panel can show it', () => {
    const next = addPanel([], {
      mentorId: 'a',
      name: 'Research',
      image: 'https://example.test/a.png',
    });
    expect(next[0].image).toBe('https://example.test/a.png');
    // And it survives a round trip through storage.
    writePanels('acme', MAIN, next);
    expect(readPanels('acme', MAIN)[0].image).toBe(
      'https://example.test/a.png',
    );
  });

  it('drops a picture that is not a string', () => {
    localStorage.setItem(
      PANEL_STORAGE_KEY,
      JSON.stringify({ acme: [{ mentorId: 'a', image: 42 }] }),
    );
    expect(readPanels('acme', MAIN)[0].image).toBeUndefined();
  });

  it('ignores an empty agent id', () => {
    expect(addPanel([panel('a')], { mentorId: '' })).toHaveLength(1);
  });

  it('closes one agent and leaves the rest', () => {
    expect(
      removePanel([panel('a'), panel('b')], 'a').map((p) => p.mentorId),
    ).toStrictEqual(['b']);
  });

  it('minimizes and restores without reordering', () => {
    const panels = [panel('a'), panel('b')];
    const down = setMinimized(panels, 'a', true);
    expect(down.map((p) => p.mentorId)).toStrictEqual(['a', 'b']);
    expect(down[0].minimized).toBe(true);
    expect(setMinimized(down, 'a', false)[0].minimized).toBe(false);
  });
});

describe('maximizing', () => {
  // The clicked agent takes the URL; the one that held it takes the clicked
  // agent's slot, so the row does not reshuffle under the person who clicked.
  it('swaps the panel with the main window, in place', () => {
    const result = maximizePanel([panel('a'), panel('b'), panel('c')], 'b', {
      mentorId: MAIN,
      name: 'Main',
    });
    expect(result?.nextMainMentorId).toBe('b');
    expect(result?.panels.map((p) => p.mentorId)).toStrictEqual([
      'a',
      MAIN,
      'c',
    ]);
    expect(result?.panels[1].name).toBe('Main');
  });

  it('restores the old main window rather than leaving it minimized', () => {
    const result = maximizePanel([panel('a', true)], 'a', { mentorId: MAIN });
    expect(result?.panels[0].minimized).toBe(false);
  });

  // Not minimized is not the same as on screen: the slots go to the panels
  // asked for most recently, so an agent arriving with no standing loses its
  // slot to one that has some — and the agent the person is now reading would
  // be the one in the dock.
  it('seats the arriving agent where the clicked one sat', () => {
    const row = showPanel([panel('a'), panel('b')], 'b', 1);
    const result = maximizePanel(row, 'b', { mentorId: MAIN, name: 'Main' });
    expect(
      visiblePanels(result?.panels ?? [], 1).map((p) => p.mentorId),
    ).toStrictEqual([MAIN]);
  });

  // A phone maximizes from the dock without ever raising the clicked panel —
  // there is no slot for `showPanel` to raise it into — so inheriting its
  // standing would leave the demoted agent behind a staler panel as soon as
  // the window grew a row.
  it('seats the arriving agent even when nothing raised the clicked one', () => {
    const row = [panel('a'), panel('b')];
    const result = maximizePanel(row, 'b', { mentorId: MAIN, name: 'Main' });
    expect(
      visiblePanels(result?.panels ?? [], 1).map((p) => p.mentorId),
    ).toStrictEqual([MAIN]);
  });

  it('refuses an agent that is not open, or the main window itself', () => {
    expect(maximizePanel([panel('a')], 'nope', { mentorId: MAIN })).toBeNull();
    expect(maximizePanel([panel('a')], MAIN, { mentorId: MAIN })).toBeNull();
    expect(maximizePanel([panel('a')], 'a', { mentorId: '' })).toBeNull();
  });
});

describe('what a panel renders', () => {
  it('points at the app’s own chat, embedded', () => {
    expect(panelSrc('acme', 'agent-1')).toBe(
      '/platform/acme/agent-1?embed=true&agent-panel=true',
    );
  });

  it('escapes ids so one cannot break out of the path', () => {
    expect(panelSrc('a/c me', 'x?y')).toBe(
      '/platform/a%2Fc%20me/x%3Fy?embed=true&agent-panel=true',
    );
  });

  it('tells the app inside that it is a panel, not any other embed', () => {
    expect(panelSrc('acme', 'a')).toContain('agent-panel=true');
  });

  // Two views of one agent would share a conversation, since the session is
  // keyed by agent. Nothing else in the app can share one.
  it('names the only case that would share a conversation', () => {
    expect(sharesSessionWith(MAIN, MAIN)).toBe(true);
    expect(sharesSessionWith('a', MAIN)).toBe(false);
    expect(sharesSessionWith('', MAIN)).toBe(false);
  });
});

describe('how many fit', () => {
  it('shows none on a phone, so the chat keeps its width', () => {
    expect(capacityFor(390)).toBe(0);
    expect(capacityFor(NARROWEST - 1)).toBe(0);
  });

  it('gives the main window the wider share before fitting any panel', () => {
    expect(capacityFor(MAIN_MIN_WIDTH + PANEL_MIN_WIDTH - 1)).toBe(0);
    expect(capacityFor(MAIN_MIN_WIDTH + PANEL_MIN_WIDTH)).toBe(1);
  });

  it('fits another panel for every panel width of room', () => {
    expect(capacityFor(MAIN_MIN_WIDTH + PANEL_MIN_WIDTH * 2)).toBe(2);
    expect(capacityFor(MAIN_MIN_WIDTH + PANEL_MIN_WIDTH * 3)).toBe(3);
  });

  it('never offers more than the panel limit', () => {
    expect(capacityFor(10000)).toBe(MAX_PANELS);
  });

  it('treats an unmeasured window as no room', () => {
    expect(capacityFor(Number.NaN)).toBe(0);
    expect(capacityFor(0)).toBe(0);
  });
});

describe('bringing an agent on screen', () => {
  const open = (...ids: string[]) => ids.map((id) => panel(id));

  // A full row used to be made by flagging whoever was displaced `minimized`,
  // which is the person's own decision and survives a resize: the displaced
  // panel was parked for good and widening never brought it back.
  it('makes room without parking anybody', () => {
    const next = showPanel(open('a', 'b'), 'b', 1);
    expect(next.every((p) => !p.minimized)).toBe(true);
    expect(visiblePanels(next, 1).map((p) => p.mentorId)).toStrictEqual(['b']);
  });

  // The bug that cost pn-07 its promise: the displaced panel stayed parked.
  it('gives a displaced agent its slot back when the window widens', () => {
    const next = showPanel(open('a', 'b'), 'b', 1);
    expect(visiblePanels(next, 2).map((p) => p.mentorId)).toStrictEqual([
      'a',
      'b',
    ]);
  });

  // Clearing the flag alone would leave the agent asked for behind one nearer
  // the front, so the click brought up the WRONG agent.
  it('brings the agent asked for, not the next one in the row', () => {
    const next = showPanel(open('a', 'b', 'c'), 'c', 1);
    expect(visiblePanels(next, 1).map((p) => p.mentorId)).toStrictEqual(['c']);
  });

  // Opening into a row with room to spare must not jump the queue, or
  // narrowing later would keep the newest panel instead of the leftmost.
  it('raises nobody who already fits', () => {
    const next = showPanel(open('a', 'b'), 'b', 3);
    expect(next.every((p) => p.shownAt === undefined)).toBe(true);
  });

  it('keeps every other agent open, just parked', () => {
    const next = showPanel(open('a', 'b', 'c'), 'c', 1);
    expect(next.map((p) => p.mentorId).sort()).toStrictEqual(['a', 'b', 'c']);
  });

  // Panels are keyed by agent, so moving one in the array moves its DOM node,
  // and moving an `<iframe>` reloads it — restoring one agent would have
  // reloaded the conversations of the panels still on screen.
  it('never changes the order, so no frame is remounted', () => {
    const before = open('a', 'b', 'c');
    const after = showPanel(before, 'c', 1);
    expect(after.map((p) => p.mentorId)).toStrictEqual(
      before.map((p) => p.mentorId),
    );
  });

  it('parks nobody when the agent already fits', () => {
    const panels = [panel('b'), panel('a', true)];
    const next = showPanel(panels, 'a', 2);
    expect(next.map((p) => p.mentorId)).toStrictEqual(['b', 'a']);
    expect(next.every((p) => !p.minimized)).toBe(true);
  });

  it('displaces nobody while a slot is free', () => {
    const next = showPanel([panel('a'), panel('b', true)], 'b', 2);
    expect(next.every((p) => !p.minimized)).toBe(true);
  });

  it('leaves an agent already on screen alone', () => {
    const panels = open('a', 'b');
    expect(showPanel(panels, 'a', 2)).toStrictEqual(panels);
  });

  it('does nothing where nothing can be shown', () => {
    const panels = open('a');
    expect(showPanel(panels, 'a', 0)).toStrictEqual(panels);
  });

  it('ignores an agent that is not open', () => {
    const panels = open('a');
    expect(showPanel(panels, 'nope', 2)).toStrictEqual(panels);
  });
});

describe('moving conversations between the two session maps', () => {
  const key = (id: string) => `acme:${id}`;

  beforeEach(() => localStorage.clear());

  // A panel writes to `session_id:framed` and the main window reads
  // `session_id`. Without the move each agent looks in the map it was never
  // written to and opens a new chat, so maximizing lost BOTH conversations.
  it('carries each agent’s conversation to the map it will be read from', () => {
    localStorage.setItem(
      TOP_SESSION_KEY,
      JSON.stringify({ [key('main')]: 's-main' }),
    );
    localStorage.setItem(
      FRAMED_SESSION_KEY,
      JSON.stringify({ [key('panel')]: 's-panel' }),
    );

    swapStoredSessions('acme', 'panel', 'main');

    const top = JSON.parse(localStorage.getItem(TOP_SESSION_KEY) as string);
    const framed = JSON.parse(
      localStorage.getItem(FRAMED_SESSION_KEY) as string,
    );
    expect(top[key('panel')]).toBe('s-panel');
    expect(framed[key('main')]).toBe('s-main');
    // And neither is left behind in the map it came from.
    expect(top[key('main')]).toBeUndefined();
    expect(framed[key('panel')]).toBeUndefined();
  });

  it('carries whichever side has a conversation', () => {
    localStorage.setItem(
      FRAMED_SESSION_KEY,
      JSON.stringify({ [key('panel')]: 's-panel' }),
    );
    swapStoredSessions('acme', 'panel', 'main');
    const top = JSON.parse(localStorage.getItem(TOP_SESSION_KEY) as string);
    expect(top[key('panel')]).toBe('s-panel');
  });

  it('writes nothing when neither agent has one yet', () => {
    swapStoredSessions('acme', 'panel', 'main');
    expect(localStorage.getItem(TOP_SESSION_KEY)).toBeNull();
  });

  it('leaves other agents’ conversations untouched', () => {
    localStorage.setItem(
      TOP_SESSION_KEY,
      JSON.stringify({ [key('main')]: 's-main', [key('other')]: 's-other' }),
    );
    swapStoredSessions('acme', 'panel', 'main');
    const top = JSON.parse(localStorage.getItem(TOP_SESSION_KEY) as string);
    expect(top[key('other')]).toBe('s-other');
  });

  it('survives a corrupt map instead of losing the swap', () => {
    localStorage.setItem(TOP_SESSION_KEY, 'not json');
    expect(() => swapStoredSessions('acme', 'panel', 'main')).not.toThrow();
  });

  it('asks for nothing without a platform', () => {
    expect(() => swapStoredSessions('', 'panel', 'main')).not.toThrow();
  });
});

describe('telling a panel frame from any other embed', () => {
  const at = (search: string) => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...window.location, search },
    });
  };

  // A panel is a frame, so every case here has to look like one.
  const framed = () =>
    Object.defineProperty(window, 'top', {
      configurable: true,
      value: { name: 'host-page' },
    });
  const topLevel = () =>
    Object.defineProperty(window, 'top', { configurable: true, value: window });

  beforeEach(framed);

  afterEach(() => {
    window.name = '';
    window.sessionStorage.clear();
    topLevel();
  });

  // `redirect-to` is origin-wide localStorage holding whole URLs, so a sign-in
  // in another tab can send a TOP-LEVEL window to a panel's address. Rendering
  // the whole app as a chrome-less panel there is the bug this prevents.
  it('is false at the top level even with the marker in the address', () => {
    topLevel();
    at('?embed=true&agent-panel=true');
    expect(isAgentPanelFrame()).toBe(false);
  });

  // This asserted only `false`, and would have passed had the guard always
  // returned false — which is the failure that matters, since it is what
  // lets the agent's script run in the person's own signed-in frame.
  it('is true for a panel’s own address', () => {
    at('?embed=true&agent-panel=true');
    expect(isAgentPanelFrame()).toBe(true);
  });

  it('is false for an ordinary embed', () => {
    at('?embed=true');
    expect(isAgentPanelFrame()).toBe(false);
  });

  it('is false at the top level', () => {
    at('');
    expect(isAgentPanelFrame()).toBe(false);
  });

  // The reset this module exists for wipes the query string. The frame's name
  // is what survives it, so the guard still holds and the agent's script stays
  // out of this person's signed-in frame.
  it('is true from the frame’s name alone, with no query left', () => {
    at('');
    window.name = PANEL_FRAME_NAME;
    expect(isAgentPanelFrame()).toBe(true);
  });

  it('is false for a frame carrying any other name', () => {
    at('?embed=true');
    window.name = 'some-host-frame';
    expect(isAgentPanelFrame()).toBe(false);
  });

  // A panel's own navigations keep the marker, read live rather than stored:
  // `window.name` is cleared when the frame is sent to another origin, which
  // the popup-blocked sign-in does, so the address has to carry it back.
  it('puts the marker on a path a panel navigates to', () => {
    at('?embed=true&agent-panel=true');
    expect(embedContextQuery()).toContain('agent-panel=true');
  });

  // The case the second carrier exists for: the name is gone and the address
  // is bare, and the query a navigation builds still says what this frame is.
  it('marks a path from the frame’s name with nothing else to go on', () => {
    at('');
    window.name = PANEL_FRAME_NAME;
    const query = embedContextQuery();
    expect(query).toContain('agent-panel=true');
    // A panel is an embed by construction, and `/sso-login-complete` honours a
    // return path only with this on it.
    expect(query).toContain('embed=true');
  });

  // A panel that reported "not embedded" would render the whole app — nav
  // bar, sidebar, a dock of its own — inside the panel column.
  it('counts as embedded on the frame’s name alone', () => {
    at('');
    window.name = PANEL_FRAME_NAME;
    expect(isEmbedMode()).toBe(true);
  });

  // Never from the store, though: that copy is tab-wide, so a sibling
  // same-origin frame would inherit it and quietly stop applying the agent's
  // own CSS and JavaScript. The frame is framed throughout, so the stored copy
  // IS read — without that this choreography could not fail.
  it('keeps the marker out of the tab-wide embed context', () => {
    expect(EMBED_CONTEXT_KEYS).not.toContain(PANEL_PARAM);

    at('?embed=true&agent-panel=true');
    persistEmbedContextFromUrl();
    expect(window.sessionStorage.getItem('ibl:embed-context')).toContain(
      'embed',
    );

    // The sibling: same tab, same store, its own frame name and a bare address
    // so the stored copy is what answers.
    at('');
    expect(embedContextQuery()).not.toContain('agent-panel');
  });

  // Only the exact value counts: a host putting anything else there must not
  // be able to turn the agent's script back on.
  it('takes nothing but the exact value for it', () => {
    at('?agent-panel=1');
    expect(isAgentPanelFrame()).toBe(false);
    at('?agent-panel=TRUE');
    expect(isAgentPanelFrame()).toBe(false);
  });
});
