'use client';

import { useCallback, useMemo, useRef } from 'react';
import { useParams } from 'next/navigation';
import {
  useGetMentorSettingsQuery,
  useGetMemsearchStatusQuery,
} from '@iblai/iblai-js/data-layer';

import { TenantKeyMentorIdParams } from '@/lib/types';
import { selectRbacPermissions } from '@/features/rbac/rbac-slice';
import { useAppSelector } from '@/lib/hooks';
import { useIsAdmin, useUsername } from '@/hooks/use-user';
import { useUserType } from '@/hooks/use-user-type';
import { useNavigate } from '@/hooks/user-navigate';
import {
  MENTOR_SEGMENTS,
  filterMentorSegments,
  mentorSegmentConfigFlags,
  type MentorSegment,
  type MentorSegmentFilterContext,
} from '@/lib/mentor-segments';

export * from '@/lib/mentor-segments';

export type UseMentorSegmentsOptions = {
  /**
   * When true, the hook resolves the mentor id from the open modal stack
   * (via `useNavigate().getMentorId()`) before falling back to the URL.
   * EditMentorModal sets this so that opening the modal for a different
   * mentor shows that mentor's tabs. The platform NavBar leaves it false
   * so its dropdown always reflects the page mentor regardless of which
   * mentor is currently being edited in a modal.
   * @default false
   */
  preferModalMentorId?: boolean;
  /**
   * Resolves the segments for exactly this agent, ignoring the modal stack
   * and the route; `null` waits for one (the Create Agent wizard before its
   * agent exists).
   */
  mentorId?: string | null;
  /** Tenant of `mentorId`, for routes without a tenant param. */
  tenantKey?: string;
};

/**
 * Hook that resolves and filters the canonical mentor segment list. Used by
 * EditMentorModal (to render its tabs) and the platform NavBar (to render
 * its dropdown). Both consumers receive the same filtered list, ensuring
 * the modal and the nav-bar can never disagree about which segments a user
 * is allowed to see.
 *
 * `isSegmentVisible` exposes the same filter pipeline for one-off items
 * (e.g. nav-bar Analytics) that aren't part of MENTOR_SEGMENTS but should
 * obey the same RBAC + visibility + user-type rules.
 */
export function useMentorSegments(options: UseMentorSegmentsOptions = {}) {
  const { preferModalMentorId = false } = options;
  const params = useParams<TenantKeyMentorIdParams>();
  const tenantKey = options.tenantKey || params.tenantKey;
  const mentorId = params.mentorId;
  const username = useUsername();
  const isAdmin = useIsAdmin();
  const rbacPermissions = useAppSelector(selectRbacPermissions);
  const { getMentorId } = useNavigate();

  const resolvedMentorId =
    options.mentorId !== undefined
      ? (options.mentorId ?? '')
      : preferModalMentorId
        ? getMentorId() || mentorId
        : mentorId;

  const { data: mentorSettings, isSuccess } = useGetMentorSettingsQuery(
    {
      mentor: resolvedMentorId,
      org: tenantKey,
      // @ts-expect-error userId is not part of the useGetMentorSettingsQuery query definition
      userId: username ?? '',
    },
    {
      skip: !resolvedMentorId || !tenantKey || !username,
    },
  );

  const { data: memsearchConfig } = useGetMemsearchStatusQuery(
    {
      org: tenantKey,
      userId: username ?? '',
    },
    {
      skip: !tenantKey || !username,
      refetchOnMountOrArgChange: true,
      refetchOnFocus: true,
    },
  );

  const isMemsearchEnabled = memsearchConfig?.enable_memsearch ?? false;

  // NOTE: no ClawMentorConfig fetch here. The Sandbox and Skills tabs stopped
  // gating on claw state (they're always reachable for their user types, with
  // any "connect a sandbox" messaging inline in the tab content), so fetching
  // `.../claw-config/` from this hook — which runs on every page for the
  // nav-bar — was a wasted request on every chat load. Surfaces that truly
  // need the config (Sandbox tab's SandboxConfig, Prompts tab) fetch it
  // themselves while mounted.

  const flags = useMemo(
    () => mentorSegmentConfigFlags(mentorSettings, isMemsearchEnabled),
    [mentorSettings, isMemsearchEnabled],
  );

  const { isUserTypeAllowed, userType } = useUserType(mentorSettings);

  // `isUserTypeAllowed` is a fresh function on every render of `useUserType`.
  // Stash it in a ref so we always read the latest version inside memos
  // without invalidating them on every parent render.
  const isUserTypeAllowedRef = useRef(isUserTypeAllowed);
  isUserTypeAllowedRef.current = isUserTypeAllowed;

  const filterContext = useMemo<MentorSegmentFilterContext>(
    () => ({
      isAdmin,
      tenantKey,
      mentorSettings,
      rbacPermissions,
      flags,
      isUserTypeAllowed: (segment) => isUserTypeAllowedRef.current(segment),
    }),
    [isAdmin, tenantKey, mentorSettings, rbacPermissions, userType, flags],
  );

  const filteredSegments = useMemo(
    () => filterMentorSegments(MENTOR_SEGMENTS, filterContext),
    [filterContext],
  );

  const isSegmentVisible = useCallback(
    (segment: MentorSegment) =>
      filterMentorSegments([segment], filterContext).length > 0,
    [filterContext],
  );

  return {
    /** Unfiltered source-of-truth list (rarely needed). */
    segments: MENTOR_SEGMENTS,
    /** The filtered list ready for both the modal and the nav-bar. */
    filteredSegments,
    /** Predicate that runs the same filter pipeline against an ad-hoc segment. */
    isSegmentVisible,
    /** Loaded mentor settings (consumers may want to react to it). */
    mentorSettings,
    /** True until the mentor settings query has succeeded. */
    isLoading: !isSuccess,
  };
}
