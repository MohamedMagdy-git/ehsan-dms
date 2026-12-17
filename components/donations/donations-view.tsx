'use client';

import React, { useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useApp } from '@/context/app-context';
import {
  Plus,
  Search,
  CheckCircle2,
  Clock,
  RotateCcw,
  HeartHandshake,
} from 'lucide-react';
import { DonationChannel } from '@/types';
import { MoneyDisplay } from '@/components/common/money-display';
import { CustomSelect } from '@/components/ui/custom-select';
import { EmptyState } from '@/components/shared/empty-state';
import { usePagination } from '@/hooks/use-pagination';
import { DataPagination } from '@/components/shared/data-pagination';
import { DonationsKpiCards } from '@/components/donations/donations-kpi-cards';

interface DonationsViewProps {
  onOpenNewDonation: () => void;
}

export function DonationsView({ onOpenNewDonation }: DonationsViewProps) {
  const { donations, metrics } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const prefersReducedMotion = useReducedMotion();
  const sectionTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.22, ease: 'easeOut' as const };

  const receivedCount = donations.filter((d) => d.status === 'received').length;
  const pledgedCount = donations.filter((d) => d.status === 'pledged').length;

  const hasActiveFilters =
    searchQuery.trim() !== '' || channelFilter !== 'all' || statusFilter !== 'all';

  const handleResetFilters = () => {
    setSearchQuery('');
    setChannelFilter('all');
    setStatusFilter('all');
  };

  const filteredDonations = useMemo(
    () =>
      donations.filter((d) => {
        const query = searchQuery.trim().toLowerCase();
        const matchesSearch =
          query === '' ||
          d.donorName.toLowerCase().includes(query) ||
          d.donorReference.toLowerCase().includes(query) ||
          (d.manualReceiptNo && d.manualReceiptNo.toLowerCase().includes(query)) ||
          (d.notes && d.notes.toLowerCase().includes(query));

        const matchesChannel = channelFilter === 'all' || d.channel === channelFilter;
        const matchesStatus = statusFilter === 'all' || d.status === statusFilter;

        return matchesSearch && matchesChannel && matchesStatus;
      }),
    [donations, searchQuery, channelFilter, statusFilter]
  );

  const listTopRef = useRef<HTMLDivElement>(null);
  const {
    page,
    pageSize,
    totalItems,
    paginatedItems: paginatedDonations,
    setPage,
    setPageSize,
  } = usePagination(filteredDonations, {
    resetKey: `${searchQuery.trim()}|${channelFilter}|${statusFilter}`,
    scrollTargetRef: listTopRef,
  });

  const getChannelLabel = (channel: DonationChannel) => {
    switch (channel) {
      case 'bank_transfer':
        return 'تحويل بنكي';
      case 'instapay':
        return 'إنستاباي (InstaPay)';
      case 'vodafone_cash':
        return 'فودافون كاش أو محفظة إلكترونية';
      case 'cash_hand':
        return 'نقدي بإيصال';
      case 'cheque':
        return 'شيك بنكي';
    }
  };

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={sectionTransition}
      className="space-y-6"
    >
      {/* Top Summary Bar & Primary Action */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="font-semibold text-slate-700">ملخص الخزينة</span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span>بالجنيه المصري (ج.م)</span>
        </div>

        <button
          type="button"
          onClick={onOpenNewDonation}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Plus size={16} />
          <span>تسجيل تبرع جديد</span>
        </button>
      </div>

      {/* Top KPI Cards (4 Unified Calm White Cards) */}
      <DonationsKpiCards
        netTreasuryBalance={metrics.netTreasuryBalance}
        receivedDonationsTotal={metrics.receivedDonationsTotal}
        pledgedDonationsTotal={metrics.pledgedDonationsTotal}
        totalCount={donations.length}
        receivedCount={receivedCount}
        pledgedCount={pledgedCount}
      />

      {/* Streamlined Filter Toolbar (3 Filters) */}
      <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-none space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search
              size={15}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              placeholder="ابحث باسم المتبرع، الكود، أو رقم الإيصال..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pr-9 pl-3 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 bg-white border border-slate-200/80 rounded-xl focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)] transition-colors"
            />
          </div>

          {/* Payment Channel Filter */}
          <CustomSelect
            value={channelFilter}
            onChange={setChannelFilter}
            options={[
              { value: 'all', label: 'كل طرق الدفع' },
              { value: 'bank_transfer', label: 'تحويل بنكي' },
              { value: 'instapay', label: 'إنستاباي (InstaPay)' },
              { value: 'vodafone_cash', label: 'فودافون كاش أو محفظة إلكترونية' },
              { value: 'cheque', label: 'شيك بنكي' },
              { value: 'cash_hand', label: 'نقدي بإيصال' },
            ]}
            ariaLabel="تصفية حسب طريقة الدفع"
            triggerClassName="h-10 text-xs font-medium border-slate-200/80"
          />

          {/* Donation Status Filter */}
          <CustomSelect
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'all', label: 'كل الحالات' },
              { value: 'received', label: 'مستلم بالخزينة' },
              { value: 'pledged', label: 'تعهد قيد التحصيل' },
            ]}
            ariaLabel="تصفية حسب حالة المبلغ"
            triggerClassName="h-10 text-xs font-medium border-slate-200/80"
          />
        </div>

        {hasActiveFilters && (
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            <span className="tabular-nums">
              عرض {filteredDonations.length} من أصل {donations.length} حركة
            </span>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 text-[var(--brand-primary)] font-semibold hover:underline cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>مسح الفلاتر</span>
            </button>
          </div>
        )}
      </div>

      {/* Donations Ledger: Responsive Mobile Cards + 6-Column Desktop Table */}
      <div
        ref={listTopRef}
        className="bg-white rounded-xl border border-slate-200/80 shadow-none overflow-hidden scroll-mt-4"
      >
        {/* Mobile View: Clean White Card List */}
        <div className="block md:hidden divide-y divide-slate-100">
          {filteredDonations.length === 0 ? (
            donations.length === 0 && !hasActiveFilters ? (
              <EmptyState
                icon={HeartHandshake}
                title="لا توجد تبرعات مسجلة بعد"
                description="سجّل أول تبرع لتغذية رصيد الخزينة"
                actionLabel="تسجيل تبرع"
                onAction={onOpenNewDonation}
              />
            ) : (
              <div className="py-10 px-4 text-center space-y-2.5">
                <p className="text-xs text-slate-500">لا توجد تبرعات تطابق اختيارات البحث</p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs font-semibold text-[var(--brand-primary)] hover:underline cursor-pointer"
                >
                  عرض كل التبرعات
                </button>
              </div>
            )
          ) : (
            paginatedDonations.map((d) => (
              <div
                key={d.id}
                className="p-4 space-y-2.5 hover:bg-slate-50/70 transition-colors"
              >
                {/* Row 1: Donor + Receipt Metadata & Amount */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 text-sm truncate">
                      {d.donorName}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap text-[11px] tabular-nums text-slate-500 mt-0.5">
                      <span>{d.donorReference}</span>
                      {d.manualReceiptNo && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>إيصال {d.manualReceiptNo}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="text-left shrink-0">
                    <MoneyDisplay amount={d.amount} size="md" variant="neutral" />
                  </div>
                </div>

                {/* Row 2: Payment Method, Date & Status */}
                <div className="flex items-center justify-between gap-2 text-[11px] pt-2 border-t border-slate-100">
                  <div className="text-slate-600 flex items-center gap-1.5 min-w-0 truncate">
                    <span className="truncate">{getChannelLabel(d.channel)}</span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="tabular-nums text-slate-500 shrink-0">
                      {d.receivedDate}
                    </span>
                  </div>

                  <div className="shrink-0">
                    {d.status === 'received' ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-[var(--brand-primary)]">
                        <CheckCircle2 size={13} className="shrink-0" />
                        <span>مستلم بالخزينة</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-medium text-slate-500">
                        <Clock size={13} className="text-slate-400 shrink-0" />
                        <span>قيد التحصيل</span>
                      </span>
                    )}
                  </div>
                </div>

                {d.notes && (
                  <p className="text-xs text-slate-600 text-right pt-1 leading-relaxed">
                    {d.notes}
                  </p>
                )}
              </div>
            ))
          )}
        </div>

        {/* Desktop View: 6-Column Clean Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-right border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-600 font-bold">
                <th className="py-3 px-4">المتبرع وبيانات السند</th>
                <th className="py-3 px-3">المبلغ (ج.م)</th>
                <th className="py-3 px-3">طريقة الدفع</th>
                <th className="py-3 px-3">تاريخ الاستلام</th>
                <th className="py-3 px-3">حالة المبلغ</th>
                <th className="py-3 px-4 text-right">ملاحظات أو شرط المتبرع</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDonations.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className={
                      donations.length === 0 && !hasActiveFilters ? 'p-2' : 'py-12 px-4 text-center'
                    }
                  >
                    {donations.length === 0 && !hasActiveFilters ? (
                      <EmptyState
                        icon={HeartHandshake}
                        title="لا توجد تبرعات مسجلة بعد"
                        description="سجّل أول تبرع لتغذية رصيد الخزينة"
                        actionLabel="تسجيل تبرع"
                        onAction={onOpenNewDonation}
                      />
                    ) : (
                      <div className="space-y-2.5">
                        <p className="text-xs text-slate-500">لا توجد تبرعات تطابق اختيارات البحث</p>
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="text-xs font-semibold text-[var(--brand-primary)] hover:underline cursor-pointer"
                        >
                          مسح الفلاتر وعرض كل التبرعات
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                paginatedDonations.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Donor & Receipt Metadata */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{d.donorName}</div>
                      <div className="flex items-center gap-1.5 flex-wrap text-[11px] tabular-nums text-slate-500 mt-0.5">
                        <span>{d.donorReference}</span>
                        {d.manualReceiptNo && (
                          <>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span>إيصال {d.manualReceiptNo}</span>
                          </>
                        )}
                      </div>
                    </td>

                    {/* Amount */}
                    <td className="py-3.5 px-3">
                      <MoneyDisplay amount={d.amount} size="sm" variant="neutral" />
                    </td>

                    {/* Payment Method */}
                    <td className="py-3.5 px-3 text-slate-700">
                      {getChannelLabel(d.channel)}
                    </td>

                    {/* Date */}
                    <td className="py-3.5 px-3 tabular-nums text-slate-600">
                      {d.receivedDate}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-3">
                      {d.status === 'received' ? (
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--brand-primary)]">
                          <CheckCircle2 size={14} className="shrink-0" />
                          <span>مستلم بالخزينة</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-500">
                          <Clock size={14} className="text-slate-400 shrink-0" />
                          <span>تعهد قيد التحصيل</span>
                        </span>
                      )}
                    </td>

                    {/* Notes */}
                    <td className="py-3.5 px-4 text-right text-xs text-slate-600 max-w-[260px] leading-relaxed">
                      {d.notes ? d.notes : <span className="text-slate-400">—</span>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <DataPagination
          page={page}
          pageSize={pageSize}
          totalItems={totalItems}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>
    </motion.div>
  );
}
