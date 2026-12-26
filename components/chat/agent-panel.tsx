'use client';

import { Maximize2, Minus, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { AgentAvatar } from '@/components/chat/agent-avatar';
import { cn } from '@/lib/utils';
import {
  type AgentPanel as Panel,
  PANEL_FRAME_NAME,
  panelSrc,
} from '@/lib/agent-panels';

interface Props {
  panel: Panel;
  tenantKey: string;
  /**
   * Parked: minimized, or pushed off a window too narrow to hold it. Hidden
   * rather than unmounted — the frame keeps the conversation, and removing it
   * would reload the chat and lose it.
   */
  hidden?: boolean;
  onMinimize: (mentorId: string) => void;
  onMaximize: (mentorId: string) => void;
  onClose: (mentorId: string) => void;
}

/**
 * One agent open beside the main window.
 *
 * The chat inside is the app's own, embedded. A second `<Chat>` on this page
 * would read the same session as the main window — the SDK keeps one in the
 * store — so each panel gets its own frame, which carries its own store and
 * its own session map.
 */
export function AgentPanel({
  panel,
  tenantKey,
  hidden = false,
  onMinimize,
  onMaximize,
  onClose,
}: Props) {
  const t = useTranslations('componentsChatAgentPanels');
  const name = panel.name || t('untitledAgent');

  const actions = [
    {
      key: 'minimize',
      label: t('minimize'),
      Icon: Minus,
      onClick: () => onMinimize(panel.mentorId),
    },
    {
      key: 'maximize',
      // Says what happens, not what the icon looks like: this agent takes the
      // main window and the address bar.
      label: t('maximize'),
      Icon: Maximize2,
      onClick: () => onMaximize(panel.mentorId),
    },
    {
      key: 'close',
      label: t('close'),
      Icon: X,
      onClick: () => onClose(panel.mentorId),
    },
  ];

  return (
    <section
      aria-label={name}
      data-testid={`agent-panel-${panel.mentorId}`}
      // `hidden` keeps it out of the layout and the accessibility tree while
      // the frame inside goes on living.
      hidden={hidden}
      className={cn(
        'min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900',
        hidden ? 'hidden' : 'flex',
      )}
    >
      <header className="flex items-center gap-2 border-b border-gray-100 px-3 py-2 dark:border-gray-800">
        <AgentAvatar name={name} image={panel.image} className="size-5" />
        <span className="min-w-0 truncate text-xs font-semibold">{name}</span>
        <span className="ml-auto flex items-center gap-1">
          {actions.map(({ key, label, Icon, onClick }) => (
            <Tooltip key={key}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label={label}
                  data-testid={`agent-panel-${key}-${panel.mentorId}`}
                  onClick={onClick}
                  className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-gray-100"
                >
                  <Icon className="size-3.5" aria-hidden="true" />
                </button>
              </TooltipTrigger>
              <TooltipContent>{label}</TooltipContent>
            </Tooltip>
          ))}
        </span>
      </header>

      <iframe
        // Keyed by agent so React never reuses a frame for a different one,
        // which would show the previous agent's conversation while it loads.
        key={panel.mentorId}
        title={name}
        // Tells the app inside that it is a panel even after a navigation has
        // dropped the query string. See PANEL_FRAME_NAME.
        name={PANEL_FRAME_NAME}
        src={panelSrc(tenantKey, panel.mentorId)}
        className="min-h-0 flex-1 border-0"
        data-testid={`agent-panel-frame-${panel.mentorId}`}
      />
    </section>
  );
}
