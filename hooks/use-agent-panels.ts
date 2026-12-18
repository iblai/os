'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from 'next/navigation';

import {
  type AgentChoice,
  type AgentPanel,
  MAX_PANELS,
  addPanel,
  canAddPanel,
  maximizePanel,
  readPanels,
  removePanel,
  setMinimized,
  showPanel,
  visiblePanels,
  swapStoredSessions,
  writePanels,
} from '@/lib/agent-panels';
import type { TenantKeyMentorIdParams } from '@/lib/types';

export interface AgentPanelsApi {
  /** The agent the URL names. Leftmost, and never closed. */
  mainMentorId: string;
  tenantKey: string;
  /** Open beside it, in the order they are shown. */
  panels: AgentPanel[];
  /** Shown beside the main window right now — the rest wait in the dock. */
  visible: AgentPanel[];
  /** Minimized, or pushed down by a window too narrow to hold them. */
  docked: AgentPanel[];
  canOpenMore: boolean;
  open: (agent: AgentChoice) => void;
  close: (mentorId: string) => void;
  minimize: (mentorId: string) => void;
  restore: (mentorId: string) => void;
  maximize: (mentorId: string, main?: Omit<AgentChoice, 'mentorId'>) => void;
}

/**
 * The agents open beside the one in the URL.
 *
 * `capacity` is how many panels the window is wide enough to show. Panels past
 * it are not closed — they wait in the dock, so narrowing the window parks
 * conversations instead of ending them.
 */
export function useAgentPanels(capacity: number): AgentPanelsApi {
  const params = useParams<TenantKeyMentorIdParams>() ?? {};
  const mainMentorId = params.mentorId ?? '';
  const tenantKey = params.tenantKey ?? '';
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();

  const [panels, setPanels] = useState<AgentPanel[]>([]);

  // After mount, never during render: localStorage is not there while the page
  // is prerendered, and reading it in render would mismatch the served HTML.
  useEffect(() => {
    setPanels(readPanels(tenantKey, mainMentorId));
  }, [tenantKey, mainMentorId]);

  const commit = useCallback(
    (next: AgentPanel[]) => {
      setPanels(writePanels(tenantKey, mainMentorId, next));
    },
    [tenantKey, mainMentorId],
  );

  // A newly opened agent is shown, not filed behind a full row.
  const open = useCallback(
    (agent: AgentChoice) =>
      commit(showPanel(addPanel(panels, agent), agent.mentorId, capacity)),
    [commit, panels, capacity],
  );

  const close = useCallback(
    (mentorId: string) => commit(removePanel(panels, mentorId)),
    [commit, panels],
  );

  const minimize = useCallback(
    (mentorId: string) => commit(setMinimized(panels, mentorId, true)),
    [commit, panels],
  );

  // Brings it on screen, parking whoever it displaces when the row is full.
  const restore = useCallback(
    (mentorId: string) => commit(showPanel(panels, mentorId, capacity)),
    [commit, panels, capacity],
  );

  const maximize = useCallback(
    (mentorId: string, main?: Omit<AgentChoice, 'mentorId'>) => {
      const next = maximizePanel(panels, mentorId, {
        mentorId: mainMentorId,
        ...main,
      });
      if (!next) return;
      // Nothing is moved for a swap that cannot happen: work out where this
      // is going first, so a path we do not recognise leaves both
      // conversations and the stored panels exactly as they were.
      const parts = (pathname ?? '').split('/');
      const base = parts.length >= 3 ? parts.slice(0, 3).join('/') : '';
      if (!base) return;

      // The two agents change which session map they read: the main window's
      // lives under `session_id`, a panel frame's under `session_id:framed`.
      // Without moving them, each would look in the map it was never written
      // to and open a new chat — maximizing lost BOTH conversations.
      swapStoredSessions(tenantKey, next.nextMainMentorId, mainMentorId);
      // Written before routing so the new main window reads the swapped set on
      // the way in, rather than the old one for a frame.
      writePanels(tenantKey, next.nextMainMentorId, next.panels);
      setPanels(next.panels);
      // Deliberately NOT `navigateToMentor`: that clears the target agent's
      // cached session to start it fresh, which is right for switching agents
      // and would throw away the conversation just maximized.
      const query = search?.toString();
      router.push(
        `${base}/${next.nextMainMentorId}${query ? `?${query}` : ''}`,
      );
    },
    [panels, mainMentorId, tenantKey, pathname, search, router],
  );

  const { visible, docked } = useMemo(() => {
    // A panel a narrower window pushed off is not minimized and keeps its
    // place, so widening brings it back with nothing to remember.
    const shown = visiblePanels(panels, capacity);
    const onScreen = new Set(shown.map((p) => p.mentorId));
    return {
      visible: shown,
      docked: panels.filter((p) => !onScreen.has(p.mentorId)),
    };
  }, [panels, capacity]);

  return {
    mainMentorId,
    tenantKey,
    panels,
    visible,
    docked,
    canOpenMore: canAddPanel(panels),
    open,
    close,
    minimize,
    restore,
    maximize,
  };
}

export { MAX_PANELS };
