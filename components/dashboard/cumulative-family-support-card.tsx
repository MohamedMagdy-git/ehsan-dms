'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, Search, Wallet, X } from 'lucide-react';
import { useApp } from '@/context/app-context';
import { normalizeCaseStatus } from '@/lib/case-status';
import { MoneyDisplay } from '@/components/common/money-display';
import { EmptyState } from '@/components/shared/empty-state';
import { ModalPortal } from '@/components/ui/modal-portal';
import { usePagination } from '@/hooks/use-pagination';
import { DataPagination } from '@/components/shared/data-pagination';

interface FamilyCumulativeSupportRow {
  caseId: string;
  name: string;
  fullName: string;
  district: string;
  totalAmount: number;
  cyclesCount: number;
  averagePerCycle: number;
  progressPercent: number;
}

const TOP_VISIBLE_FAMILIES_LIMIT = 5;

function formatCyclesCountArabic(count: number): string {
  if (count === 1) return 'دورة واحدة';
  if (count === 2) return 'دورتان';
  if (count >= 3 && count <= 10) return `${count} دورات`;
  return `${count} دورة`;
}

function formatFamiliesCountArabic(count: number): string {
  if (count === 0) return 'لا توجد أسر';
  if (count === 1) return 'أسرة واحدة';
  if (count === 2) return 'أسرتان';
  if (count >= 3 && count <= 10) return `${count} أسر`;
  return `${count} أسرة`;
}

function normalizeArabicText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');
}

export function CumulativeFamilySupportCard() {
  const { allocations, cases, setActiveSection, setSelectedCaseId } = useApp();
  const [isAllFamiliesModalOpen, setIsAllFamiliesModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const {
    rows,
    totalCumulativeDisbursed,
    averagePerBeneficiaryFamily,
    beneficiaryFamiliesCount,
    totalRegisteredCases,
  } = useMemo(() => {
    const caseMap = new Map(cases.map((c) => [c.id, c]));
    const activeCasesCount = cases.filter(
      (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) !== 'deleted'
    ).length;

    const approvedCycles = Object.values(allocations).filter(
      (cycle) => cycle && (cycle.status === 'approved' || cycle.status === 'closed')
    );

    const familyTotals = new Map<
      string,
      {
        caseId: string;
        fallbackName: string;
        totalAmount: number;
        cycleIds: Set<string>;
      }
    >();

    approvedCycles.forEach((cycle) => {
      (cycle.items || []).forEach((item) => {
        if (item.isExcluded || item.approvedAmount <= 0) return;
        const existing = familyTotals.get(item.caseId);
        if (existing) {
          existing.totalAmount += item.approvedAmount;
          existing.cycleIds.add(cycle.id || cycle.period);
        } else {
          familyTotals.set(item.caseId, {
            caseId: item.caseId,
            fallbackName: item.caseName,
            totalAmount: item.approvedAmount,
            cycleIds: new Set([cycle.id || cycle.period]),
          });
        }
      });
    });

    const aggregated = Array.from(familyTotals.values()).sort(
      (a, b) =>
        b.totalAmount - a.totalAmount ||
        b.cycleIds.size - a.cycleIds.size ||
        a.fallbackName.localeCompare(b.fallbackName, 'ar')
    );

    const maxFamilyTotal = aggregated.length > 0 ? aggregated[0].totalAmount : 0;
    const totalDisbursed = aggregated.reduce((sum, entry) => sum + entry.totalAmount, 0);
    const fundedFamilies = aggregated.length;
    const avgPerFamily =
      fundedFamilies > 0 ? Math.round(totalDisbursed / fundedFamilies) : 0;

    const formattedRows: FamilyCumulativeSupportRow[] = aggregated.map((entry) => {
      const matchedCase = caseMap.get(entry.caseId);
      const fullName = matchedCase?.fullName || entry.fallbackName;
      const nameParts = fullName.trim().split(/\s+/);
      const shortName =
        nameParts.length >= 2 ? `${nameParts[0]} ${nameParts[1]}` : fullName;
      const cyclesCount = entry.cycleIds.size;
      const averagePerCycle =
        cyclesCount > 0 ? Math.round(entry.totalAmount / cyclesCount) : 0;
      const progressPercent =
        maxFamilyTotal > 0 ? Math.round((entry.totalAmount / maxFamilyTotal) * 100) : 0;

      return {
        caseId: entry.caseId,
        name: shortName,
        fullName,
        district: matchedCase?.district || '',
        totalAmount: entry.totalAmount,
        cyclesCount,
        averagePerCycle,
        progressPercent,
      };
    });

    return {
      rows: formattedRows,
      totalCumulativeDisbursed: totalDisbursed,
      averagePerBeneficiaryFamily: avgPerFamily,
      beneficiaryFamiliesCount: fundedFamilies,
      totalRegisteredCases: activeCasesCount,
    };
  }, [allocations, cases]);

  const topRows = useMemo(
    () => rows.slice(0, TOP_VISIBLE_FAMILIES_LIMIT),
    [rows]
  );

  const filteredModalRows = useMemo(() => {
    const query = normalizeArabicText(searchQuery);
    if (!query) return rows;
    return rows.filter((item) => {
      const searchableName = normalizeArabicText(item.fullName);
      const searchableDistrict = normalizeArabicText(item.district);
      return searchableName.includes(query) || searchableDistrict.includes(query);
    });
  }, [rows, searchQuery]);

  const modalListTopRef = useRef<HTMLDivElement>(null);
  const {
    page: modalPage,
    pageSize: modalPageSize,
    totalItems: modalTotalItems,
    paginatedItems: paginatedModalRows,
    setPage: setModalPage,
    setPageSize: setModalPageSize,
  } = usePagination(filteredModalRows, {
    defaultPageSize: 15,
    resetKey: `${isAllFamiliesModalOpen}|${searchQuery.trim()}`,
    scrollTargetRef: modalListTopRef,
  });

  const openAllFamiliesModal = () => {
    setSearchQuery('');
    setIsAllFamiliesModalOpen(true);
  };

  const closeAllFamiliesModal = () => {
    setIsAllFamiliesModalOpen(false);
    setSearchQuery('');
  };

  useEffect(() => {
    if (!isAllFamiliesModalOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsAllFamiliesModalOpen(false);
        setSearchQuery('');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isAllFamiliesModalOpen]);

  const renderFamilyRow = (item: FamilyCumulativeSupportRow, closeModalOnSelect: boolean) => (
    <button
      key={item.caseId}
      type="button"
      onClick={() => {
        if (closeModalOnSelect) {
          closeAllFamiliesModal();
        }
        setSelectedCaseId(item.caseId);
      }}
      className="w-full text-right p-2.5 rounded-xl border border-transparent hover:bg-slate-50/80 hover:border-slate-200/70 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/30 block"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs mb-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="font-semibold text-slate-800 tracking-tight truncate"
            title={item.fullName}
          >
            {item.name}
          </span>
          {item.district && (
            <span className="text-[11px] text-slate-400 hidden sm:inline truncate">
              {item.district}
            </span>
          )}
          <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/70 text-[10.5px] font-medium text-slate-600 tabular-nums whitespace-nowrap shrink-0">
            {formatCyclesCountArabic(item.cyclesCount)}
          </span>
        </div>

        <div className="flex items-center gap-2 tabular-nums shrink-0">
          <MoneyDisplay amount={item.totalAmount} size="sm" variant="teal" />
          <span
            className="text-[11px] text-slate-500 whitespace-nowrap"
            suppressHydrationWarning
          >
            متوسط {item.averagePerCycle.toLocaleString('en-US')} ج.م / دورة
          </span>
        </div>
      </div>

      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-[#005756] rounded-full transition-all duration-300"
          style={{ width: `${item.progressPercent}%` }}
        />
      </div>
    </button>
  );

  return (
    <>
      <div className="lg:col-span-2 p-5 md:p-6 bg-white rounded-xl border border-slate-200/80 shadow-none flex flex-col gap-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">
              إجمالي الدعم التراكمي للأسر
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              حصر المبالغ المنصرفة وعدد الدورات لكل أسرة عبر الدورات المعتمدة
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto shrink-0">
            {rows.length > TOP_VISIBLE_FAMILIES_LIMIT && (
              <button
                type="button"
                onClick={openAllFamiliesModal}
                className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-[#005756] hover:border-slate-300/80 transition-colors cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/30"
              >
                عرض الكل ({rows.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveSection('reports')}
              className="text-xs text-[#005756] font-semibold hover:underline flex items-center gap-1 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/30 rounded"
            >
              <span>سجل الدورات</span>
              <ChevronLeft size={14} />
            </button>
          </div>
        </div>

        {/* Top 5 Cumulative Disbursements List (No Internal Scroll) */}
        {topRows.length === 0 ? (
          <div className="flex-1 flex items-center justify-center rounded-xl bg-slate-50/70 border border-slate-200/70">
            <EmptyState
              icon={Wallet}
              title="لا توجد دورات صرف معتمدة حتى الآن"
            />
          </div>
        ) : (
          <div className="flex-1 space-y-1.5">
            {topRows.map((item) => renderFamilyRow(item, false))}
          </div>
        )}

        {/* Bottom 3-Metric Cumulative Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 text-xs tabular-nums">
          <div className="flex items-center justify-between sm:block pb-2 sm:pb-0 border-b sm:border-b-0 border-slate-200/70">
            <span className="text-[11px] text-slate-500 block">
              إجمالي المنصرف التراكمي
            </span>
            <div className="sm:mt-1">
              <MoneyDisplay amount={totalCumulativeDisbursed} size="sm" variant="teal" />
            </div>
          </div>

          <div className="flex items-center justify-between sm:block pb-2 sm:pb-0 border-b sm:border-b-0 sm:border-r border-slate-200/70 sm:pr-3">
            <span className="text-[11px] text-slate-500 block">
              متوسط نصيب الأسرة
            </span>
            <div className="sm:mt-1">
              <MoneyDisplay amount={averagePerBeneficiaryFamily} size="sm" variant="neutral" />
            </div>
          </div>

          {rows.length > 0 ? (
            <button
              type="button"
              onClick={openAllFamiliesModal}
              className="group flex items-center justify-between sm:block sm:border-r border-slate-200/70 sm:pr-3 text-right rounded-lg sm:rounded-none hover:text-[#005756] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/30"
            >
              <span className="text-[11px] text-slate-500 group-hover:text-[#005756] transition-colors flex items-center gap-1">
                <span>الأسر المستفيدة</span>
                <ChevronLeft
                  size={12}
                  className="text-slate-400 group-hover:text-[#005756] transition-colors hidden sm:inline"
                />
              </span>
              <span className="text-sm font-bold text-slate-900 group-hover:text-[#005756] transition-colors sm:mt-1 flex items-center gap-1">
                <span>
                  {beneficiaryFamiliesCount} من {totalRegisteredCases} أسرة
                </span>
                <ChevronLeft
                  size={13}
                  className="text-slate-400 group-hover:text-[#005756] transition-colors sm:hidden"
                />
              </span>
            </button>
          ) : (
            <div className="flex items-center justify-between sm:block sm:border-r border-slate-200/70 sm:pr-3">
              <span className="text-[11px] text-slate-500 block">
                الأسر المستفيدة
              </span>
              <span className="text-sm font-bold text-slate-900 sm:mt-1 block">
                {beneficiaryFamiliesCount} من {totalRegisteredCases} أسرة
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Full Beneficiary Families Cumulative Support Modal */}
      {isAllFamiliesModalOpen && (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cumulative-families-modal-title"
            className="fixed inset-0 z-[60] bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
            onClick={closeAllFamiliesModal}
          >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[85vh] text-right"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
              <div>
                <h3
                  id="cumulative-families-modal-title"
                  className="text-base sm:text-lg font-bold text-slate-800"
                >
                  إجمالي الدعم التراكمي للأسر
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  القائمة الكاملة للأسر المستفيدة عبر الدورات المعتمدة
                </p>
              </div>
              <button
                type="button"
                onClick={closeAllFamiliesModal}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/35"
                aria-label="إغلاق"
              >
                <X size={18} />
              </button>
            </div>

            {/* Quick Search Bar */}
            <div className="px-6 py-3 bg-white border-b border-slate-100 shrink-0">
              <div className="relative">
                <Search
                  size={15}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث باسم الأسرة أو المنطقة..."
                  className="w-full pr-9 pl-8 py-2 text-xs bg-slate-50/80 border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#005756]/50 focus:ring-2 focus:ring-[#005756]/15 transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
                    aria-label="مسح البحث"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>

            {/* Full Families List */}
            <div className="px-4 sm:px-5 py-3 overflow-y-auto flex-1 bg-white">
              <div ref={modalListTopRef} />
              {filteredModalRows.length > 0 ? (
                <div className="space-y-1.5">
                  {paginatedModalRows.map((item) => renderFamilyRow(item, true))}
                </div>
              ) : (
                <div className="py-10 text-center text-xs text-slate-500">
                  لا توجد أسر مطابقة لبحثك
                </div>
              )}
            </div>

            <DataPagination
              page={modalPage}
              pageSize={modalPageSize}
              totalItems={modalTotalItems}
              onPageChange={setModalPage}
              onPageSizeChange={setModalPageSize}
              className="shrink-0"
            />

            {/* Modal Footer */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <span className="text-xs text-slate-500 tabular-nums">
                {searchQuery.trim()
                  ? `${formatFamiliesCountArabic(filteredModalRows.length)} من أصل ${rows.length}`
                  : formatFamiliesCountArabic(rows.length)}
              </span>
              <button
                type="button"
                onClick={closeAllFamiliesModal}
                className="px-4 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/35"
              >
                إغلاق
              </button>
            </div>
          </div>
          </div>
        </ModalPortal>
      )}
    </>
  );
}
