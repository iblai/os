import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const push = vi.fn();
const params = vi.fn();
const pathname = vi.fn();

const search = vi.fn(() => new URLSearchParams());
vi.mock('next/navigation', () => ({
  useParams: () => params(),
  useRouter: () => ({ push }),
  usePathname: () => pathname(),
  useSearchParams: () => search(),
}));

import { useAgentPanels } from '@/hooks/use-agent-panels';
import { PANEL_STORAGE_KEY, readPanels } from '@/lib/agent-panels';

const MAIN = 'main-agent';

const render = (capacity = 3) =>
  renderHook(({ c }) => useAgentPanels(c), { initialProps: { c: capacity } });

describe('useAgentPanels', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    params.mockReturnValue({ tenantKey: 'acme', mentorId: MAIN });
    pathname.mockReturnValue(`/platform/acme/${MAIN}`);
  });

  it('opens with nothing beside the main window', () => {
    const { result } = render();
    expect(result.current.panels).toStrictEqual([]);
    expect(result.current.mainMentorId).toBe(MAIN);
    expect(result.current.canOpenMore).toBe(true);
  });

  it('opens an agent and remembers it', () => {
    const { result } = render();
    act(() => result.current.open({ mentorId: 'a', name: 'Research' }));
    expect(result.current.visible.map((p) => p.mentorId)).toStrictEqual(['a']);
    expect(readPanels('acme', MAIN)[0].name).toBe('Research');
  });

  it('closes an agent', () => {
    const { result } = render();
    act(() => result.current.open({ mentorId: 'a' }));
    act(() => result.current.close('a'));
    expect(result.current.panels).toStrictEqual([]);
    expect(readPanels('acme', MAIN)).toStrictEqual([]);
  });

  it('minimizes into the dock and restores from it', () => {
    const { result } = render();
    act(() => result.current.open({ mentorId: 'a' }));
    act(() => result.current.minimize('a'));
    expect(result.current.visible).toStrictEqual([]);
    expect(result.current.docked.map((p) => p.mentorId)).toStrictEqual(['a']);
    act(() => result.current.restore('a'));
    expect(result.current.visible.map((p) => p.mentorId)).toStrictEqual(['a']);
  });

  it('says when no more agents fit', () => {
    const { result } = render();
    act(() => result.current.open({ mentorId: 'a' }));
    act(() => result.current.open({ mentorId: 'b' }));
    act(() => result.current.open({ mentorId: 'c' }));
    expect(result.current.canOpenMore).toBe(false);
  });

  // Narrowing the window must park conversations, never end them.
  it('parks the overflow in the dock when the window is too narrow', () => {
    const { result, rerender } = render(3);
    act(() => result.current.open({ mentorId: 'a' }));
    act(() => result.current.open({ mentorId: 'b' }));
    rerender({ c: 1 });
    expect(result.current.visible.map((p) => p.mentorId)).toStrictEqual(['a']);
    expect(result.current.docked.map((p) => p.mentorId)).toStrictEqual(['b']);
    expect(result.current.panels).toHaveLength(2);
  });

  it('shows none at all on a window with no room', () => {
    const { result, rerender } = render(3);
    act(() => result.current.open({ mentorId: 'a' }));
    rerender({ c: 0 });
    expect(result.current.visible).toStrictEqual([]);
    expect(result.current.docked).toHaveLength(1);
  });

  describe('maximize', () => {
    it('routes to the maximized agent and swaps the old main into its slot', () => {
      const { result } = render();
      act(() => result.current.open({ mentorId: 'a' }));
      act(() => result.current.open({ mentorId: 'b' }));
      act(() => result.current.maximize('b', { name: 'Main' }));

      expect(push).toHaveBeenCalledWith('/platform/acme/b');
      expect(result.current.panels.map((p) => p.mentorId)).toStrictEqual([
        'a',
        MAIN,
      ]);
    });

    // This used to assert the session map was UNTOUCHED, and passed while
    // maximizing lost both conversations: a panel writes to
    // `session_id:framed` and the main window reads `session_id`, so the map
    // this watched could sit unchanged while each agent silently started over.
    it('carries each conversation into the map its new home reads', () => {
      localStorage.setItem(
        'session_id',
        JSON.stringify({ [`acme:${MAIN}`]: 'session-main' }),
      );
      localStorage.setItem(
        'session_id:framed',
        JSON.stringify({ 'acme:b': 'session-b' }),
      );
      const { result } = render();
      act(() => result.current.open({ mentorId: 'b' }));
      act(() => result.current.maximize('b'));

      const top = JSON.parse(localStorage.getItem('session_id') as string);
      const framed = JSON.parse(
        localStorage.getItem('session_id:framed') as string,
      );
      // b took the main window, so its conversation is where a top-level page
      // looks; the demoted agent's is where a frame looks.
      expect(top['acme:b']).toBe('session-b');
      expect(framed[`acme:${MAIN}`]).toBe('session-main');
    });

    // `navigateToMentor` clears the target's cached session to start it fresh.
    // Routing by path keeps it, which is what makes the move above possible.
    it('never clears a conversation on the way through', () => {
      localStorage.setItem(
        'session_id:framed',
        JSON.stringify({ 'acme:b': 'session-b' }),
      );
      const { result } = render();
      act(() => result.current.open({ mentorId: 'b' }));
      act(() => result.current.maximize('b'));
      const top = JSON.parse(localStorage.getItem('session_id') as string);
      expect(top['acme:b']).toBe('session-b');
    });

    it('stores the swapped set against the agent taking the URL', () => {
      const { result } = render();
      act(() => result.current.open({ mentorId: 'b' }));
      act(() => result.current.maximize('b'));
      // Read as the new main window would on its way in.
      expect(readPanels('acme', 'b').map((p) => p.mentorId)).toStrictEqual([
        MAIN,
      ]);
    });

    // A shareable-link token or an embed flag must survive the swap.
    it('keeps whatever the URL was carrying', () => {
      search.mockReturnValue(new URLSearchParams({ token: 'abc' }));
      const { result } = render();
      act(() => result.current.open({ mentorId: 'b' }));
      act(() => result.current.maximize('b'));
      expect(push).toHaveBeenCalledWith('/platform/acme/b?token=abc');
      search.mockReturnValue(new URLSearchParams());
    });

    it('stores the demoted agent’s name and picture, not a grey circle', () => {
      const { result } = render();
      act(() => result.current.open({ mentorId: 'b' }));
      act(() =>
        result.current.maximize('b', {
          name: 'Conference',
          image: 'https://img.test/c.png',
        }),
      );
      expect(result.current.panels[0]).toMatchObject({
        mentorId: MAIN,
        name: 'Conference',
        image: 'https://img.test/c.png',
      });
    });

    // A path that is not a platform route must not be turned into one.
    it('goes nowhere when the path is not a platform route', () => {
      pathname.mockReturnValue('/');
      const { result } = render();
      act(() => result.current.open({ mentorId: 'b' }));
      act(() => result.current.maximize('b'));
      expect(push).not.toHaveBeenCalled();
    });

    it('does nothing for an agent that is not open', () => {
      const { result } = render();
      act(() => result.current.maximize('nope'));
      expect(push).not.toHaveBeenCalled();
    });
  });

  // The open set is the platform's workspace, so changing which agent holds
  // the URL keeps it. Reaching a panel's agent by any route — the switcher,
  // a link, Back — therefore behaves like maximizing it.
  it('keeps the open agents when another takes the URL', () => {
    const { result, rerender } = render();
    act(() => result.current.open({ mentorId: 'a' }));
    act(() => result.current.open({ mentorId: 'b' }));
    params.mockReturnValue({ tenantKey: 'acme', mentorId: 'other-main' });
    rerender({ c: 3 });
    expect(result.current.panels.map((p) => p.mentorId)).toStrictEqual([
      'a',
      'b',
    ]);
  });

  it('drops an agent from the panels once it holds the URL', () => {
    const { result, rerender } = render();
    act(() => result.current.open({ mentorId: 'a' }));
    act(() => result.current.open({ mentorId: 'b' }));
    params.mockReturnValue({ tenantKey: 'acme', mentorId: 'b' });
    rerender({ c: 3 });
    expect(result.current.panels.map((p) => p.mentorId)).toStrictEqual(['a']);
  });

  it('asks for nothing before the route has params', () => {
    params.mockReturnValue(undefined);
    const { result } = render();
    expect(result.current.mainMentorId).toBe('');
    expect(result.current.panels).toStrictEqual([]);
  });

  it('survives a corrupt stored value', () => {
    localStorage.setItem(PANEL_STORAGE_KEY, 'not json');
    const { result } = render();
    expect(result.current.panels).toStrictEqual([]);
  });
});
