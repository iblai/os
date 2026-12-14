'use client';

import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { AgentAvatar } from '@/components/chat/agent-avatar';
import { AgentPanelPicker } from '@/components/chat/agent-panel-picker';
import type { AgentPanel } from '@/lib/agent-panels';

interface Props {
  /** Minimized, or pushed down by a window too narrow to show them. */
  docked: AgentPanel[];
  /** Every agent that cannot be opened again — those open, plus the main window. */
  taken: string[];
  /** False on a window with no room beside the main one; the dock then only parks. */
  canAddHere: boolean;
  canOpenMore: boolean;
  onOpen: (agent: { mentorId: string; name?: string; image?: string }) => void;
  onRestore: (mentorId: string) => void;
  onClose: (mentorId: string) => void;
}

/**
 * The agents open but not on screen.
 *
 * Each one is still live — minimizing parks a conversation, only Close ends
 * it — so the pill is how a person gets back to it. Nothing renders when
 * there is nothing parked: an empty strip would cost height for no reason.
 */
export function AgentPanelDock({
  docked,
  taken,
  canAddHere,
  canOpenMore,
  onOpen,
  onRestore,
  onClose,
}: Props) {
  const t = useTranslations('componentsChatAgentPanels');
  // Nothing parked and nowhere to put a new one: an empty strip would cost
  // height for no reason.
  if (docked.length === 0 && !canAddHere) return null;

  return (
    <div
      // A name needs a role to reach the accessibility tree; without one the
      // label is simply dropped.
      role="group"
      aria-label={t('dockLabel')}
      data-testid="agent-panel-dock"
      className="flex shrink-0 flex-wrap items-center gap-2 px-1 pt-1 pb-2"
    >
      {docked.length > 0 && (
        <span className="text-[10px] font-semibold tracking-wide text-gray-400 uppercase">
          {t('dockLabel')}
        </span>
      )}
      {docked.map((panel) => {
        const name = panel.name || t('untitledAgent');
        return (
          <span
            key={panel.mentorId}
            data-testid={`agent-dock-pill-${panel.mentorId}`}
            className="flex items-center gap-1 rounded-full border border-gray-200 bg-white pr-1 pl-1 text-xs dark:border-gray-700 dark:bg-gray-900"
          >
            <button
              type="button"
              onClick={() => onRestore(panel.mentorId)}
              data-testid={`agent-dock-restore-${panel.mentorId}`}
              className="flex items-center gap-1.5 rounded-full py-1 pr-1.5 pl-1 hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <AgentAvatar name={name} image={panel.image} className="size-4" />
              <span className="max-w-28 truncate">{name}</span>
            </button>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label={t('closeNamed', { name })}
                  data-testid={`agent-dock-close-${panel.mentorId}`}
                  onClick={() => onClose(panel.mentorId)}
                  className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-gray-100"
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </TooltipTrigger>
              <TooltipContent>{t('closeNamed', { name })}</TooltipContent>
            </Tooltip>
          </span>
        );
      })}
      {canAddHere && (
        <AgentPanelPicker
          taken={taken}
          canOpenMore={canOpenMore}
          onOpen={onOpen}
        />
      )}
    </div>
  );
}
