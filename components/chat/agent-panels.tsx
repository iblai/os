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

  // Asked for only once an agent is open, so an ordinary chat pays nothing.
  const enrich = useAgentDirectory(panels.length > 0);

  // An embedded chat is already inside something — one of these panels, the
  // extension's side panel, a host page's widget. It must not grow panels of
  // its own, or every panel would carry a dock of its own.
  if (embedded) return <>{children}</>;

  const onScreen = new Set(visible.map((p) => p.mentorId));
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
        {/* Every open agent stays mounted, parked ones included. Minimizing
            keeps a conversation; unmounting the frame would reload the chat
            and lose it. Hidden, never removed. */}
        {panels.map((panel) => (
          <AgentPanel
            key={panel.mentorId}
            panel={enrich(panel)}
            tenantKey={tenantKey}
            hidden={!onScreen.has(panel.mentorId)}
            onMinimize={minimize}
            onMaximize={maximize}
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
        onRestore={restore}
        onClose={close}
      />
    </div>
  );
}
