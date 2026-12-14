import React from 'react';
import { useParams } from 'next/navigation';

import { useDebounce } from 'use-debounce';

import { useUsername } from '@/hooks/use-user';
import { TenantKeyMentorIdParams } from '@/lib/types';
import {
  useGetAiSearchMentorsQuery,
  useGetMentorsQuery,
  useGetPublicMentorsQuery,
} from '@iblai/iblai-js/data-layer';

export function useMentorsWithPagination(
  itemsPerPage = 5,
  options?: { createdBy?: string; enabled?: boolean },
) {
  const { tenantKey } = useParams<TenantKeyMentorIdParams>();
  const username = useUsername();
  // When set, restricts the list to mentors CREATED BY this user (the
  // `created_by` search filter). Used by "My Agents" for non-admins so a
  // student only sees the agents they made, not others' in the tenant.
  const createdBy = options?.createdBy;
  // Callers that only need the list sometimes (a picker that is usually shut)
  // pass `enabled: false` so an unopened list costs no request.
  const enabled = options?.enabled ?? true;
  const [searchQuery, setSearchQuery] = React.useState('');
  const [debouncedSearchQuery] = useDebounce(searchQuery, 500);
  const [currentPage, setCurrentPage] = React.useState(1);

  const [queryParams, setQueryParams] = React.useState({
    limit: itemsPerPage,
    offset: 0,
    query: debouncedSearchQuery,
    orderBy: 'created_at',
    orderDirection: 'desc',
  });

  const {
    data: mentors,
    isLoading: isMentorsLoading,
    isFetching: isMentorsFetching,
    isUninitialized: isMentorsUninitialized,
    error: mentorsError,
  } = useGetMentorsQuery(
    {
      org: tenantKey,
      username: username ?? '',
      ...(createdBy ? { createdBy } : {}),
      ...queryParams,
    },
    {
      skip: !enabled || !tenantKey || !username,
      refetchOnMountOrArgChange: true,
    },
  );

  const {
    data: publicMentors,
    isLoading: isPublicMentorsLoading,
    isFetching: isPublicMentorsFetching,
    isUninitialized: isPublicMentorsUninitialized,
    error: publicMentorsError,
  } = useGetPublicMentorsQuery(
    { ...queryParams },
    {
      skip: !enabled || username,
      refetchOnMountOrArgChange: true,
    },
  );

  // Effect to update offset when page changes
  React.useEffect(() => {
    setQueryParams((prev) => ({
      ...prev,
      offset: (currentPage - 1) * itemsPerPage,
    }));
  }, [currentPage, itemsPerPage]);

  // Effect to update query parameter when search changes
  React.useEffect(() => {
    setQueryParams((prev) => ({
      ...prev,
      query: debouncedSearchQuery,
      offset: 0, // Reset to first page when search changes
    }));
    setCurrentPage(1); // Also reset current page state
  }, [debouncedSearchQuery]);

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
    // Scroll to top of the list when changing pages
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Calculate total pages based on count and limit
  const mentorsTotalPages = mentors
    ? Math.ceil(mentors.count / itemsPerPage)
    : 0;
  const publicMentorsTotalPages = publicMentors
    ? Math.ceil(publicMentors.count / itemsPerPage)
    : 0;
  const totalPages = username ? mentorsTotalPages : publicMentorsTotalPages;

  return {
    mentors: username ? mentors?.results || [] : publicMentors?.results || [],
    totalCount: username ? mentors?.count || 0 : publicMentors?.count || 0,
    isLoading: username ? isMentorsLoading : isPublicMentorsLoading,
    isFetching: username ? isMentorsFetching : isPublicMentorsFetching,
    // True before the query has been asked at all. A caller that enables the
    // query late cannot otherwise tell "nothing yet" from "nothing found".
    isUninitialized: username
      ? isMentorsUninitialized
      : isPublicMentorsUninitialized,
    error: username ? mentorsError : publicMentorsError,
    searchQuery,
    setSearchQuery,
    currentPage,
    totalPages,
    handlePageChange,
    queryParams,
    itemsPerPage,
  };
}

// Paginated agent list backed by the fast `/api/ai-search/mentors/` endpoint.
// Returns only publicly-discoverable agents but loads far faster than the
// org/user search; used by the shared agent-picker grid.
export function useAiSearchMentorsWithPagination(itemsPerPage = 8) {
  const { tenantKey } = useParams<TenantKeyMentorIdParams>();
  const [searchQuery, setSearchQuery] = React.useState('');
  const [debouncedSearchQuery] = useDebounce(searchQuery, 500);
  const [currentPage, setCurrentPage] = React.useState(1);

  const [queryParams, setQueryParams] = React.useState({
    limit: itemsPerPage,
    offset: 0,
    query: debouncedSearchQuery,
  });

  const { data, isLoading, isFetching, error } = useGetAiSearchMentorsQuery(
    {
      platform_key: tenantKey ?? '',
      query: debouncedSearchQuery || undefined,
      limit: queryParams.limit,
      offset: queryParams.offset,
    },
    {
      skip: !tenantKey,
      refetchOnMountOrArgChange: true,
    },
  );

  // Effect to update offset when page changes
  React.useEffect(() => {
    setQueryParams((prev) => ({
      ...prev,
      offset: (currentPage - 1) * itemsPerPage,
    }));
  }, [currentPage, itemsPerPage]);

  // Effect to update query parameter when search changes
  React.useEffect(() => {
    setQueryParams((prev) => ({
      ...prev,
      query: debouncedSearchQuery,
      offset: 0, // Reset to first page when search changes
    }));
    setCurrentPage(1); // Also reset current page state
  }, [debouncedSearchQuery]);

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
    // Scroll to top of the list when changing pages
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const totalPages = data ? Math.ceil(data.count / itemsPerPage) : 0;

  return {
    mentors: data?.results ?? [],
    totalCount: data?.count ?? 0,
    isLoading,
    isFetching,
    error,
    searchQuery,
    setSearchQuery,
    currentPage,
    totalPages,
    handlePageChange,
    queryParams,
    itemsPerPage,
  };
}
