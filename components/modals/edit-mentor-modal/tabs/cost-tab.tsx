'use client';

import { AnalyticsFinancialStats } from '@iblai/iblai-js/web-containers';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useNavigate } from '@/hooks/user-navigate';
import { TenantKeyMentorIdParams } from '@/lib/types';

/**
 * Finance › Cost: the agent's Analytics › Costs view (spend, token usage,
 * traces) rendered inside the modal instead of on the full analytics page.
 * Always scoped to the agent being edited, so no agent picker.
 */
export function CostTab() {
  const t = useTranslations('editMentorCostTab');
  const { tenantKey, mentorId } = useParams<TenantKeyMentorIdParams>();
  const { getMentorId } = useNavigate();
  const activeMentorId = getMentorId() || mentorId;

  if (!tenantKey || !activeMentorId) return null;

  return (
    <div className="flex h-full flex-col">
      <div className="hidden h-[73px] flex-shrink-0 items-center border-b border-gray-200 bg-white p-4 lg:flex">
        <div>
          <h3 className="mb-1 text-base font-medium text-gray-900">
            {t('title')}
          </h3>
          <p className="text-xs text-gray-700">{t('description')}</p>
        </div>
      </div>
      <div className="scrollbar-hide flex-1 overflow-y-auto p-4">
        <AnalyticsFinancialStats
          tenantKey={tenantKey}
          mentorId={activeMentorId}
          selectedMentorId={activeMentorId}
        />
      </div>
    </div>
  );
}
