'use client';

import React from 'react';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { DEFAULT_PAGE_SIZE_OPTIONS } from '@/hooks/use-pagination';

export interface DataPaginationProps {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange?: (nextPageSize: number) => void;
  pageSizeOptions?: readonly number[];
  showPageSizeSelector?: boolean;
  variant?: 'attached' | 'standalone';
  className?: string;
}

type PageToken = number | 'ellipsis-start' | 'ellipsis-end';

function buildPageTokens(currentPage: number, totalPages: number): PageToken[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  if (currentPage <= 3) {
    return [1, 2, 3, 4, 'ellipsis-end', totalPages];
  }
  if (currentPage >= totalPages - 2) {
    return [1, 'ellipsis-start', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }
  return [
    1,
    'ellipsis-start',
    currentPage - 1,
    currentPage,
    currentPage + 1,
    'ellipsis-end',
    totalPages,
  ];
}

export function DataPagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  showPageSizeSelector = true,
  variant = 'attached',
  className = '',
}: DataPaginationProps) {
  if (totalItems === 0 || totalItems <= pageSize) {
    return null;
  }

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const from = (safePage - 1) * pageSize + 1;
  const to = Math.min(safePage * pageSize, totalItems);
  const pageTokens = buildPageTokens(safePage, totalPages);

  const canPrev = safePage > 1;
  const canNext = safePage < totalPages;

  const containerTone =
    variant === 'standalone'
      ? 'bg-white rounded-xl border border-slate-200/80 shadow-none'
      : 'bg-white border-t border-slate-200/80';

  return (
    <nav
      aria-label="التنقل بين الصفحات"
      dir="rtl"
      className={`${containerTone} ${className}`.trim()}
    >
      {/* Desktop Layout */}
      <div className="hidden sm:flex items-center justify-between gap-4 px-4 py-3">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-xs text-slate-600 tabular-nums">
            عرض <strong className="font-semibold text-slate-900">{from}</strong> –{' '}
            <strong className="font-semibold text-slate-900">{to}</strong> من أصل{' '}
            <strong className="font-semibold text-slate-900">{totalItems}</strong>
          </span>

          {showPageSizeSelector && onPageSizeChange && (
            <div className="relative inline-flex items-center">
              <select
                aria-label="عدد العناصر في الصفحة"
                value={pageSize}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                className="appearance-none h-8 pr-2.5 pl-7 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:border-slate-300 focus:outline-hidden focus:border-[#005756] focus:ring-2 focus:ring-[#005756]/15 transition-colors cursor-pointer tabular-nums"
              >
                {pageSizeOptions.map((size) => (
                  <option key={size} value={size}>
                    {size} لكل صفحة
                  </option>
                ))}
              </select>
              <ChevronDown
                size={13}
                aria-hidden="true"
                className="pointer-events-none absolute left-2 text-slate-400"
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!canPrev}
            onClick={() => onPageChange(safePage - 1)}
            className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronRight size={14} className="text-slate-500 shrink-0" />
            <span>السابق</span>
          </button>

          <div className="flex items-center gap-1" role="list">
            {pageTokens.map((token) =>
              typeof token === 'number' ? (
                <button
                  key={token}
                  type="button"
                  aria-current={token === safePage ? 'page' : undefined}
                  onClick={() => onPageChange(token)}
                  className={`min-w-[32px] h-8 px-2 rounded-lg border text-xs tabular-nums transition-colors cursor-pointer ${
                    token === safePage
                      ? 'bg-[#005756] border-[#005756] text-white font-semibold'
                      : 'bg-white border-slate-200 text-slate-700 font-medium hover:bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  {token}
                </button>
              ) : (
                <span
                  key={token}
                  aria-hidden="true"
                  className="px-1.5 text-xs text-slate-400 select-none"
                >
                  ...
                </span>
              )
            )}
          </div>

          <button
            type="button"
            disabled={!canNext}
            onClick={() => onPageChange(safePage + 1)}
            className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <span>التالي</span>
            <ChevronLeft size={14} className="text-slate-500 shrink-0" />
          </button>
        </div>
      </div>

      {/* Mobile Compact Layout */}
      <div className="flex sm:hidden items-center justify-between gap-2 px-3 py-2.5">
        <button
          type="button"
          disabled={!canPrev}
          onClick={() => onPageChange(safePage - 1)}
          className="min-h-[44px] px-3.5 inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronRight size={15} className="text-slate-500 shrink-0" />
          <span>السابق</span>
        </button>

        <span className="text-xs font-semibold text-slate-700 tabular-nums text-center">
          صفحة {safePage} من {totalPages}
        </span>

        <button
          type="button"
          disabled={!canNext}
          onClick={() => onPageChange(safePage + 1)}
          className="min-h-[44px] px-3.5 inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <span>التالي</span>
          <ChevronLeft size={15} className="text-slate-500 shrink-0" />
        </button>
      </div>
    </nav>
  );
}
