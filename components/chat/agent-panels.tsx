'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';

import { AgentPanel } from '@/components/chat/agent-panel';
import { AgentPanelDock } from '@/components/chat/agent-panel-dock';
import { useAgentDirectory } from '@/hooks/use-agent-directory';
import { useAgentPanels } from '@/hooks/use-agent-panels';
import { useEmbedMode } from '@/hooks/use-embed-mode';
import { capacityFor } from '@/lib/agent-panels';

interface Props {
  /** The chat for the agent in the URL. Always rendered, always leftmost. */
  children: ReactNode;
}

/**
 * How many panels this element is wide enough to show.
 *
 * Measured rather than guessed from the viewport: the chat sits inside a
 * sidebar layout, so the window being wide says nothing about the room left
 * here. Starts at zero and only grows once measured, so the first paint is
 * the main window alone — never a panel that jumps away.
 */
function useCapacity(ref: React.RefObject<HTMLElement | null>): number {
  const [capacity, setCapacity] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const measure = () => setCapacity(capacityFor(element.clientWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return capacity;
}

/**
 * The main window and the agents open beside it.
 *
 * `children` — the main window's chat — is rendered unconditionally and
 * first. Nothing here may delay it: panels are read from storage after mount
 * and appear when they are ready.
 */
export function AgentPanels({ children }: Props) {
  const row = useRef<HTMLDivElement>(null);
  const capacity = useCapacity(row);
  const embedded = useEmbedMode();
  const {
    tenantKey,
    mainMentorId,
    panels,
    visible,
    docked,
    canOpenMore,
    open,
    minimize,
    maximize,
    close,
    restore,
  } = useAgentPanels(capacity);

  // Asked for only when this page will actually draw panels: never inside a
  // panel's own frame, and never before something is open.
  const enrich = useAgentDirectory(!embedded && panels.length > 0);

  // An embedded chat is already inside something — one of these panels, the
  // extension's side panel, a host page's widget. It must not grow panels of
  // its own, or every panel would carry a dock of its own.
  if (embedded) return <>{children}</>;

  // The agent giving up the main window keeps its name and picture, or it
  // lands in the dock as an unnamed grey circle. The URL carries only its id,
  // so they come from the same list the panels use.
  const main = enrich({ mentorId: mainMentorId, minimized: false });
  const promote = (mentorId: string) =>
    maximize(mentorId, { name: main.name, image: main.image });

  const onScreen = new Set(visible.map((p) => p.mentorId));
  // A window with no room beside the main one shows no panel at all, so
  // mounting their frames would be up to three hidden copies of the whole app
  // — worst on the phone where it is most expensive. Nothing is lost: with no
  // slot to return to, a parked agent is reached by taking the main window.
  const mounted = capacity > 0 ? panels : [];
  // The main window's agent counts as taken: a panel for it would be a second
  // view of one conversation.
  const taken = [mainMentorId, ...panels.map((p) => p.mentorId)];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={row} className="flex min-h-0 flex-1 gap-2">
        <div
          className="flex min-w-0 flex-[2] flex-col"
          data-testid="main-window"
        >
          {children}
        </div>
        {/* A panel that could be shown here stays mounted even while parked,
            so minimizing keeps its conversation. Where nothing can be shown
            at all the frames go, and a turn in flight goes with them — the
            cost of not holding hidden copies of the whole app on a phone. */}
        {mounted.map((panel) => (
          <AgentPanel
            key={panel.mentorId}
            panel={enrich(panel)}
            tenantKey={tenantKey}
            hidden={!onScreen.has(panel.mentorId)}
            onMinimize={minimize}
            onMaximize={promote}
            onClose={close}
          />
        ))}
      </div>
      <AgentPanelDock
        docked={docked.map(enrich)}
        taken={taken}
        canAddHere={capacity > 0}
        canOpenMore={canOpenMore}
        onOpen={open}
        // Restoring needs a free slot. Without one — a phone, or a window
        // already showing all it can — the agent takes the main window
        // instead. Keyed on a free slot, not on capacity: with room for two
        // and three open, the third pill would otherwise call restore on a
        // panel that is not minimized and nothing would happen.
        onRestore={visible.length < capacity ? restore : promote}
        onClose={close}
      />
    </div>
  );
}
