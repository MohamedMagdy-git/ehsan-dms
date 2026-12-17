'use client';

import { useCallback, useMemo, useState, type RefObject } from 'react';

export const DEFAULT_PAGE_SIZE = 15;
export const DEFAULT_PAGE_SIZE_OPTIONS = [15, 30, 50] as const;

export interface UsePaginationOptions {
  defaultPageSize?: number;
  pageSizeOptions?: readonly number[];
  resetKey?: string | number;
  scrollTargetRef?: RefObject<HTMLElement | null>;
}

export interface UsePaginationResult<T> {
  page: number;
  pageSize: number;
  pageSizeOptions: readonly number[];
  totalItems: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
  from: number;
  to: number;
  paginatedItems: T[];
  setPage: (nextPage: number) => void;
  setPageSize: (nextSize: number) => void;
}

export function usePagination<T>(
  items: readonly T[],
  options: UsePaginationOptions = {}
): UsePaginationResult<T> {
  const {
    defaultPageSize = DEFAULT_PAGE_SIZE,
    pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
    resetKey,
    scrollTargetRef,
  } = options;

  const [pageSize, setPageSizeState] = useState<number>(defaultPageSize);
  const [pageState, setPageState] = useState<{
    page: number;
    key: string | number | undefined;
  }>({
    page: 1,
    key: resetKey,
  });

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const rawPage = pageState.key === resetKey ? pageState.page : 1;
  const page = Math.min(Math.max(1, rawPage), totalPages);

  const startIndex = (page - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const from = totalItems === 0 ? 0 : startIndex + 1;
  const to = Math.min(endIndex, totalItems);

  const paginatedItems = useMemo(
    () => items.slice(startIndex, endIndex),
    [items, startIndex, endIndex]
  );

  const scrollToTarget = useCallback(() => {
    const el = scrollTargetRef?.current;
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [scrollTargetRef]);

  const setPage = useCallback(
    (nextPage: number) => {
      const clamped = Math.min(Math.max(1, nextPage), totalPages);
      setPageState({ page: clamped, key: resetKey });
      scrollToTarget();
    },
    [resetKey, totalPages, scrollToTarget]
  );

  const setPageSize = useCallback(
    (nextSize: number) => {
      if (!Number.isFinite(nextSize) || nextSize <= 0) return;
      setPageSizeState(nextSize);
      setPageState({ page: 1, key: resetKey });
      scrollToTarget();
    },
    [resetKey, scrollToTarget]
  );

  return {
    page,
    pageSize,
    pageSizeOptions,
    totalItems,
    totalPages,
    startIndex,
    endIndex,
    from,
    to,
    paginatedItems,
    setPage,
    setPageSize,
  };
}
