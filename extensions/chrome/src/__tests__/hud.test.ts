import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BEAT_MS, BRAND, doingLine, startHud, WATCHDOG_MS } from '../hud';
import { OVERLAY_ATTR } from '../page-scripts';
import {
  groupTitle,
  markTab,
  TITLE_MAX,
  sweepStaleMarks,
  unmarkTab,
  type TabMark,
} from '../tab-group';
import { installChromeStub, type ChromeStub } from './chrome.stub';

let chromeStub: ChromeStub;

const host = () => document.querySelector(`[${OVERLAY_ATTR}]`);
const injected = (name: string) =>
  chromeStub.stub.scripting.executeScript.mock.calls.filter(
    ([call]) => (call as { func: { name: string } }).func.name === name,
  );

beforeEach(() => {
  document.body.innerHTML = '<main><h1>Billing</h1></main>';
  chromeStub = installChromeStub();
});

afterEach(() => {
  host()?.remove();
  vi.useRealTimers();
});

describe('the brand colour', () => {
  it('is the one the side panel paints with', () => {
    // Two files, one colour: the panel and the page a run is driving must not
    // drift apart.
    // Read, not imported: vitest serves a stylesheet import as an empty
    // string, which would make this assertion pass for the wrong reason.
    // Relative to this file, not to the working directory: the panel is built
    // from more than one place (this package, and a consuming app's repo).
    const css = readFileSync(resolve(__dirname, '..', 'panel.css'), 'utf-8');
    expect(css).toContain(`--primary: ${BRAND}`);
  });
});

describe('doingLine', () => {
  it('names the action in the present tense, with its target', () => {
    // The panel's own list is written after the fact and stays in the past
    // tense; the bar says what is happening now.
    expect(doingLine('click', '[12] button "Continue"')).toBe(
      'Clicking [12] button "Continue"',
    );
    expect(doingLine('read_page', '')).toBe('Reading this page');
  });

  it('falls back for a tool with no wording of its own', () => {
    expect(doingLine('click_at', '(10, 20)')).toBe('Working on this page');
  });
});

describe('startHud', () => {
  it('puts the overlay on the page, in the top frame only', async () => {
    const hud = startHud(7);
    await vi.waitFor(() => expect(host()).not.toBeNull());
    const [call] = injected('mountHud')[0] as [
      { target: { frameIds: number[] } },
    ];
    expect(call.target.frameIds).toEqual([0]);
    await hud.stop();
  });

  it('keeps beating, which is what puts it back after a navigation', async () => {
    vi.useFakeTimers();
    const hud = startHud(7);
    await vi.advanceTimersByTimeAsync(0);
    expect(injected('mountHud')).toHaveLength(1);
    // A navigation takes the overlay with the document; the next beat is what
    // brings it back, with no navigation event to listen for.
    host()?.remove();
    await vi.advanceTimersByTimeAsync(2500);
    expect(host()).not.toBeNull();
    expect(injected('mountHud').length).toBeGreaterThan(1);
    await hud.stop();
  });

  it('asks for a watchdog longer than its own beat', () => {
    // Otherwise the overlay clears itself between two healthy beats.
    expect(WATCHDOG_MS).toBeGreaterThan(BEAT_MS * 2);
  });

  it('takes the overlay down and stops beating', async () => {
    vi.useFakeTimers();
    const hud = startHud(7);
    await vi.advanceTimersByTimeAsync(0);
    await hud.stop();
    expect(host()).toBeNull();
    const beats = injected('mountHud').length;
    await vi.advanceTimersByTimeAsync(10000);
    expect(injected('mountHud')).toHaveLength(beats);
  });

  // Both ways round are wrong: a mount landing after the removal leaves the
  // user reading that their page is being driven, and a removal landing after
  // the next run's mount takes the marker off a page that is being driven.
  it('waits for a paint that was still in flight before taking the overlay down', async () => {
    // When each injection LANDS, not when it was issued: the removal being
    // issued first is fine, it landing first is the bug.
    const landed: string[] = [];
    let landMount: (() => void) | undefined;
    chromeStub.stub.scripting.executeScript.mockImplementation(
      async (call: { func: { name: string } }) => {
        if (call.func.name === 'mountHud') {
          await new Promise<void>((resolve) => {
            landMount = resolve;
          });
        }
        landed.push(call.func.name);
        return [];
      },
    );

    const hud = startHud(7);
    await vi.waitFor(() => expect(landMount).toBeDefined());

    let stopped = false;
    const stopping = hud.stop().then(() => {
      stopped = true;
    });
    // Still out, so the stop cannot have finished.
    await Promise.resolve();
    expect(stopped).toBe(false);

    landMount!();
    await stopping;

    // One removal, and it landed after the mount it had to outlive.
    expect(landed.filter((name) => name === 'removeHud')).toHaveLength(1);
    expect(landed.indexOf('mountHud')).toBeLessThan(
      landed.indexOf('removeHud'),
    );
  });

  it('says what is happening, and rings the element it is about to touch', async () => {
    const hud = startHud(7);
    await vi.waitFor(() => expect(host()).not.toBeNull());
    hud.say('click', '[3] button "Pay"', { x: 10, y: 20, w: 30, h: 40 });
    await vi.waitFor(() => {
      const [options] = injected('mountHud').at(-1)![0].args as [
        { status: string; target: unknown },
      ];
      expect(options.status).toBe('Clicking [3] button "Pay"');
      expect(options.target).toEqual({ x: 10, y: 20, w: 30, h: 40 });
    });
    hud.thinking();
    await vi.waitFor(() => {
      const [options] = injected('mountHud').at(-1)![0].args as [
        { status: string; target: unknown },
      ];
      expect(options.status).toBe('Working on this page');
      expect(options.target).toBeNull();
    });
    await hud.stop();
  });

  it('never lets a failed injection end a run', async () => {
    chromeStub.stub.scripting.executeScript.mockRejectedValue(
      new Error('Frame was removed.'),
    );
    const hud = startHud(7);
    hud.say('click', '[1] button "Go"');
    await expect(hud.away(async () => 'captured')).resolves.toBe('captured');
    await expect(hud.stop()).resolves.toBeUndefined();
  });

  describe('getting out of the way', () => {
    it('hides for a capture and puts itself back', async () => {
      const hud = startHud(7);
      await vi.waitFor(() => expect(host()).not.toBeNull());
      const seen: (string | undefined)[] = [];
      await hud.away(async () => {
        seen.push((host() as HTMLElement).style.display);
      });
      expect(seen).toEqual(['none']);
      expect((host() as HTMLElement).style.display).toBe('');
      await hud.stop();
    });

    it('leaves the overlay alone for a click it is not over', async () => {
      const hud = startHud(7);
      await vi.waitFor(() => expect(host()).not.toBeNull());
      // jsdom lays nothing out: the bar's box is zero-sized at the origin.
      await hud.dodge({ x: 400, y: 400 }, async () => {
        expect((host() as HTMLElement).style.display).toBe('');
      });
      await hud.stop();
    });

    it('steps aside for a click that would land on it', async () => {
      const hud = startHud(7);
      await vi.waitFor(() => expect(host()).not.toBeNull());
      await hud.dodge({ x: 0, y: 0 }, async () => {
        // A trusted click lands on whatever is at the point; the bar must
        // never be what it lands on.
        expect((host() as HTMLElement).style.display).toBe('none');
      });
      expect((host() as HTMLElement).style.display).toBe('');
      await hud.stop();
    });

    it('puts itself back even when the action throws', async () => {
      const hud = startHud(7);
      await vi.waitFor(() => expect(host()).not.toBeNull());
      await expect(
        hud.away(async () => {
          throw new Error('click failed');
        }),
      ).rejects.toThrow('click failed');
      expect((host() as HTMLElement).style.display).toBe('');
      await hud.stop();
    });
  });

  describe('the press', () => {
    const pressId = () => {
      const [options] = injected('mountHud').at(-1)![0].args as [
        { pressId?: number },
      ];
      return options.pressId ?? 0;
    };
    const rect = { x: 10, y: 20, w: 30, h: 40 };

    // Separate from `say` on purpose: `say` runs before the confirmation card
    // and before the action, so counting there would animate a press the user
    // declined or the page refused.
    it('counts a press for a tool that presses', async () => {
      const hud = startHud(7);
      await vi.waitFor(() => expect(host()).not.toBeNull());
      hud.say('click', '[3] button "Pay"', rect);
      await vi.waitFor(() => expect(pressId()).toBe(0));

      hud.pressed('click');
      await vi.waitFor(() => expect(pressId()).toBe(1));
      await hud.stop();
    });

    it('counts each press, so a second one in the same place still shows', async () => {
      const hud = startHud(7);
      await vi.waitFor(() => expect(host()).not.toBeNull());
      hud.say('click', '[3] button "Pay"', rect);
      hud.pressed('click');
      await vi.waitFor(() => expect(pressId()).toBe(1));

      hud.pressed('click');
      await vi.waitFor(() => expect(pressId()).toBe(2));
      await hud.stop();
    });

    // The keyboard is not the pointer: a tap mark on a field being typed into
    // reads as a click that never happened.
    it('counts nothing for a tool that does not press', async () => {
      const hud = startHud(7);
      await vi.waitFor(() => expect(host()).not.toBeNull());
      hud.say('type', '[3] textbox "Email"', rect);
      hud.pressed('type');

      await vi.waitFor(() => expect(pressId()).toBe(0));
      await hud.stop();
    });

    it('counts nothing when there is nothing to press on', async () => {
      const hud = startHud(7);
      await vi.waitFor(() => expect(host()).not.toBeNull());
      hud.say('click', 'somewhere', null);
      hud.pressed('click');

      await vi.waitFor(() => expect(pressId()).toBe(0));
      await hud.stop();
    });
  });

  describe('the tab-strip marker', () => {
    it('groups the driven tab, named and in the brand colour', async () => {
      // No goal: the app's own name is what the strip gets.
      const hud = startHud(7);
      await vi.waitFor(() => expect(chromeStub.grouped.get(7)).toBeDefined());
      const groupId = chromeStub.grouped.get(7)!;
      expect(chromeStub.groups.get(groupId)).toEqual({
        title: 'ibl.ai',
        color: 'blue',
      });
      await hud.stop();
      expect(chromeStub.grouped.has(7)).toBe(false);
    });

    // Two runs both reading "ibl.ai" is the thing this replaces: the strip is
    // where you look to tell them apart.
    it('names the group after what the run was asked to do', async () => {
      const hud = startHud(7, 'Find where monetization is enabled');
      await vi.waitFor(() => expect(chromeStub.grouped.get(7)).toBeDefined());
      const groupId = chromeStub.grouped.get(7)!;
      expect(chromeStub.groups.get(groupId)).toEqual({
        title: 'Find where monetization is…',
        color: 'blue',
      });
      await hud.stop();
    });

    it('ungroups a tab grouped while the run was already ending', async () => {
      const hud = startHud(7);
      // Nothing awaited: the marking is still in flight when the run ends.
      await hud.stop();
      await vi.waitFor(() => expect(chromeStub.grouped.has(7)).toBe(false));
    });
  });
});

describe('groupTitle', () => {
  it('uses the goal when it is short enough to read whole', () => {
    expect(groupTitle('Book a flight')).toBe('Book a flight');
  });

  it('cuts a long goal at a word, not mid-word', () => {
    expect(groupTitle('Find where monetization is enabled in this app')).toBe(
      'Find where monetization is…',
    );
  });

  // A goal whose first word runs past the limit has no boundary worth
  // honouring; cutting at one would leave nothing.
  it('cuts mid-word when there is no usable boundary', () => {
    const title = groupTitle(`${'x'.repeat(40)} tail`);
    expect(title).toBe(`${'x'.repeat(TITLE_MAX)}…`);
  });

  it('tidies the whitespace a chat box leaves behind', () => {
    expect(groupTitle('  Book   a\n flight  ')).toBe('Book a flight');
  });

  it.each([
    ['empty', ''],
    ['blank', '   '],
    ['null', null],
    ['absent', undefined],
  ])('falls back to the app name for a %s goal', (_label, goal) => {
    expect(groupTitle(goal)).toBe('ibl.ai');
  });
});

describe('markTab', () => {
  it('leaves a tab the user has already grouped alone', async () => {
    chromeStub.grouped.set(7, 42);
    expect(await markTab(7)).toBeNull();
    // Their window, their arrangement: moving the tab out to mark it, and
    // failing to put it back exactly, is worse than having no marker.
    expect(chromeStub.stub.tabs.group).not.toHaveBeenCalled();
    expect(chromeStub.grouped.get(7)).toBe(42);
  });

  it('is a courtesy, never a reason a run cannot start', async () => {
    chromeStub.stub.tabs.group.mockRejectedValue(new Error('no'));
    expect(await markTab(7)).toBeNull();
  });
});

describe('unmarkTab', () => {
  it('does nothing for a tab that has moved to another group', async () => {
    const mark = await markTab(7);
    chromeStub.grouped.set(7, 999);
    await unmarkTab(mark);
    // The user dragged it somewhere; ungrouping it now would be our doing.
    expect(chromeStub.stub.tabs.ungroup).not.toHaveBeenCalled();
    expect(chromeStub.grouped.get(7)).toBe(999);
  });

  it('does nothing when there was never a mark', async () => {
    await unmarkTab(null);
    expect(chromeStub.stub.tabs.ungroup).not.toHaveBeenCalled();
  });
});

describe('sweepStaleMarks', () => {
  /** What a worker killed mid-run leaves behind: a grouped tab, and its record. */
  const abandonRun = async (tabId: number): Promise<TabMark | null> => {
    const mark = await markTab(tabId);
    chromeStub.stub.tabs.group.mockClear();
    return mark;
  };

  it('takes back the marker a run that never ended left on the tab', async () => {
    await abandonRun(7);
    expect(chromeStub.grouped.has(7)).toBe(true);

    await sweepStaleMarks();

    expect(chromeStub.grouped.has(7)).toBe(false);
    expect(chromeStub.store.tabMarks).toEqual([]);
  });

  it('lets the next run mark a tab a dead worker had left grouped', async () => {
    await abandonRun(7);
    await sweepStaleMarks();

    // The point of the sweep: without it the tab is still in our group, and
    // markTab — rightly, since it cannot tell our leftovers from the user's
    // own grouping — leaves it alone, so every later run goes unmarked.
    const mark = await markTab(7);
    expect(mark).not.toBeNull();
    expect(chromeStub.grouped.get(7)).toBe(mark!.groupId);
  });

  it('leaves a tab the user has since moved into a group of their own', async () => {
    await abandonRun(7);
    chromeStub.grouped.set(7, 999);

    await sweepStaleMarks();

    expect(chromeStub.stub.tabs.ungroup).not.toHaveBeenCalled();
    expect(chromeStub.grouped.get(7)).toBe(999);
    // Not ours any more, so there is nothing left to come back for.
    expect(chromeStub.store.tabMarks).toEqual([]);
  });

  it('keeps a mark whose tab it could not reach, for the next start', async () => {
    const mark = await abandonRun(7);
    chromeStub.stub.tabs.ungroup.mockRejectedValue(new Error('busy'));

    await sweepStaleMarks();

    expect(chromeStub.store.tabMarks).toEqual([mark]);
  });

  it('drops the mark of a tab that has been closed', async () => {
    await abandonRun(7);
    chromeStub.stub.tabs.get.mockRejectedValue(new Error('No tab with id 7'));

    await sweepStaleMarks();

    expect(chromeStub.store.tabMarks).toEqual([]);
  });

  it('does nothing when no run left anything behind', async () => {
    await sweepStaleMarks();
    expect(chromeStub.stub.tabs.ungroup).not.toHaveBeenCalled();
  });
});

describe('saying why a marker never appeared', () => {
  // The whole point of these lines: a marker that never shows used to look
  // exactly like a run that was never started, and only the user's eyes could
  // tell the difference.
  it('says why the first paint failed, once, not once per beat', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    chromeStub.stub.scripting.executeScript.mockRejectedValue(
      new Error('Cannot access contents of the page'),
    );
    vi.useFakeTimers();

    const hud = startHud(7);
    await vi.advanceTimersByTimeAsync(0);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toContain(
      'could not be put on this tab',
    );

    // Four more beats, still nothing on the page, still one line.
    await vi.advanceTimersByTimeAsync(BEAT_MS * 4);
    expect(warn).toHaveBeenCalledTimes(1);

    vi.useRealTimers();
    await hud.stop();
    warn.mockRestore();
  });

  it('stays quiet about a failure between two good paints', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.useFakeTimers();

    const hud = startHud(7);
    await vi.advanceTimersByTimeAsync(0);
    // Painted once; a beat that lands mid-navigation is the ordinary kind of
    // failure, and the next one puts the overlay back.
    chromeStub.stub.scripting.executeScript.mockRejectedValueOnce(
      new Error('Frame with ID 0 was removed'),
    );
    await vi.advanceTimersByTimeAsync(BEAT_MS * 2);

    expect(warn).not.toHaveBeenCalled();
    vi.useRealTimers();
    await hud.stop();
    warn.mockRestore();
  });

  it('says why it left the tab strip alone', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    chromeStub.grouped.set(7, 42);

    expect(await markTab(7)).toBeNull();

    expect(String(info.mock.calls[0]?.[0])).toContain('already in a tab group');
    info.mockRestore();
  });

  it('says why grouping failed', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    chromeStub.stub.tabs.group.mockRejectedValue(new Error('no'));

    expect(await markTab(7)).toBeNull();

    expect(String(warn.mock.calls[0]?.[0])).toContain('could not mark the tab');
    warn.mockRestore();
  });

  it('says when this Chrome offers no tab groups at all', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    // What a permission withheld on update looks like from in here.
    delete (chromeStub.stub as { tabGroups?: unknown }).tabGroups;

    expect(await markTab(7)).toBeNull();

    expect(String(warn.mock.calls[0]?.[0])).toContain(
      'does not offer tab groups',
    );
    warn.mockRestore();
  });
});
