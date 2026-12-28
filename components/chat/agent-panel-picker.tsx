'use client';

import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { AgentAvatar } from '@/components/chat/agent-avatar';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useMentorsWithPagination } from '@/hooks/use-mentors';

interface Props {
  /** Agents already shown or parked, plus the one in the URL — none can open twice. */
  taken: string[];
  canOpenMore: boolean;
  onOpen: (agent: { mentorId: string; name?: string; image?: string }) => void;
}

interface Agent {
  unique_id?: string;
  name?: string;
  profile_image?: string;
}

/**
 * Picks another agent to open beside the main window.
 *
 * An agent already open is left out of the list rather than shown and
 * refused: its conversation is keyed by agent, so a second view of it would
 * be the same thread twice.
 */
export function AgentPanelPicker({ taken, canOpenMore, onOpen }: Props) {
  const t = useTranslations('componentsChatAgentPanels');
  const [open, setOpen] = useState(false);
  // Asked for only while the list is on screen. Querying on mount would add a
  // request to every chat load for a list most people never open.
  const {
    mentors,
    searchQuery,
    setSearchQuery,
    isLoading,
    isUninitialized,
    error,
  } = useMentorsWithPagination(20, { enabled: open });
  // The first render after opening has asked for nothing yet: the query is
  // uninitialized, so `isLoading` is false and the list is empty. Without
  // this, "No other agents to open" flashes before the list arrives.
  const waiting = isLoading || isUninitialized;

  const choices = (mentors as Agent[])
    .filter((m) => m.unique_id && !taken.includes(m.unique_id))
    .slice(0, 20);

  if (!canOpenMore) {
    // The limit is reached. Saying so beats a control that does nothing.
    return (
      <span
        data-testid="agent-picker-full"
        className="text-[11px] text-gray-400"
      >
        {t('limitReached')}
      </span>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-testid="agent-picker-open"
          className="flex items-center gap-1 rounded-full border border-dashed border-gray-300 px-2.5 py-1 text-xs text-gray-500 hover:border-gray-400 hover:text-gray-800 dark:border-gray-600 dark:hover:text-gray-200"
        >
          <Plus className="size-3" aria-hidden="true" />
          {t('addAgent')}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-2">
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t('searchAgents')}
          aria-label={t('searchAgents')}
          data-testid="agent-picker-search"
          className="mb-2 h-8 text-xs"
        />
        <div
          className="max-h-60 overflow-y-auto"
          data-testid="agent-picker-list"
        >
          {waiting && (
            <p className="px-1 py-2 text-xs text-gray-500">{t('loading')}</p>
          )}
          {/* Said apart from "none to open": a list that failed to arrive is
              not an answer about how many agents there are, and saying it was
              sent anyone reading it looking for agents they have. Only when
              there is nothing to show, though — a refetch that fails over a
              list already fetched keeps the list, and a failure notice above
              agents the person can click says the opposite of what they see. */}
          {!waiting && Boolean(error) && choices.length === 0 && (
            <p
              className="px-1 py-2 text-xs text-gray-500"
              data-testid="agent-picker-error"
            >
              {t('loadFailed')}
            </p>
          )}
          {!waiting && !error && choices.length === 0 && (
            <p
              className="px-1 py-2 text-xs text-gray-500"
              data-testid="agent-picker-empty"
            >
              {t('noAgents')}
            </p>
          )}
          {choices.map((agent) => (
            <button
              key={agent.unique_id}
              type="button"
              data-testid={`agent-picker-choice-${agent.unique_id}`}
              onClick={() => {
                onOpen({
                  mentorId: agent.unique_id as string,
                  name: agent.name,
                  image: agent.profile_image,
                });
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded px-1 py-1.5 text-left text-xs hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              <AgentAvatar
                name={agent.name}
                image={agent.profile_image}
                className="size-5"
              />
              <span className="min-w-0 truncate">
                {agent.name || t('untitledAgent')}
              </span>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
