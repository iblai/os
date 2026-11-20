'use client';

import { ItemMonetization } from '@iblai/iblai-js/web-containers';
import { useGetMentorSettingsQuery } from '@iblai/iblai-js/data-layer';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useUsername } from '@/hooks/use-user';
import { useNavigate } from '@/hooks/user-navigate';
import { config } from '@/lib/config';
import { TenantKeyMentorIdParams } from '@/lib/types';

/**
 * Finance › Monetization: the SDK's single-item paywall + pricing for this
 * agent. Who sees the tab is decided by the segment registry (tenant
 * `enable_monetization` + `#can_sell_items`), so this only renders it.
 */
export function MonetizationTab() {
  const t = useTranslations('editMentorMonetizationTab');
  const { tenantKey, mentorId } = useParams<TenantKeyMentorIdParams>();
  const username = useUsername();
  const { getMentorId } = useNavigate();
  const activeMentorId = getMentorId() || mentorId;

  // Same query the modal sidebar already made, so this hits the cache; the
  // name is what the paywall record is listed under.
  const { data: mentorSettings } = useGetMentorSettingsQuery(
    {
      mentor: activeMentorId,
      org: tenantKey,
      // @ts-expect-error userId is not part of the useGetMentorSettingsQuery query definition
      userId: username ?? '',
    },
    { skip: !activeMentorId || !tenantKey || !username },
  );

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
        <ItemMonetization
          platformKey={tenantKey}
          authURL={config.authUrl()}
          itemType="agent"
          itemId={activeMentorId}
          itemName={mentorSettings?.mentor_name}
        />
      </div>
    </div>
  );
}
