'use client';

import React from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CalendarCheck2,
  ChevronLeft,
  Plus,
  Wallet,
} from 'lucide-react';

export interface TreasuryOverviewCardsProps {
  receivedDonationsTotal: number;
  approvedAssistanceTotal: number;
  disbursedAssistanceTotal: number;
  netTreasuryBalance: number;
  approvedCyclesCount: number;
  isAllocationApproved: boolean;
  dashboardCycleTitle: string;
  fundedFamiliesCount: number;
  onOpenDonationBreakdown: () => void;
  onOpenNewDonation: () => void;
}

function formatFundedFamiliesLabel(count: number): string {
  if (count === 1) return 'أسرة واحدة مستفيدة';
  if (count === 2) return 'أسرتان مستفيدتان';
  if (count >= 3 && count <= 10) return `${count} أسر مستفيدة`;
  return `${count} أسرة مستفيدة`;
}

function formatApprovedCyclesLabel(count: number): string {
  if (count <= 0) return 'لم تُعتمد دورات صرف بعد';
  if (count === 1) return '1 دورة شهرية معتمدة';
  if (count <= 10) return `${count} دورات شهرية معتمدة`;
  return `${count} دورة شهرية معتمدة`;
}

interface StandardTreasuryCard {
  id: string;
  title: string;
  amount: number;
  contextLine: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

export function TreasuryOverviewCards({
  receivedDonationsTotal,
  approvedAssistanceTotal,
  disbursedAssistanceTotal,
  netTreasuryBalance,
  approvedCyclesCount,
  isAllocationApproved,
  dashboardCycleTitle,
  fundedFamiliesCount,
  onOpenDonationBreakdown,
  onOpenNewDonation,
}: TreasuryOverviewCardsProps) {
  const standardCards: StandardTreasuryCard[] = [
    {
      id: 'received',
      title: 'إجمالي التبرعات المستلمة',
      amount: receivedDonationsTotal,
      contextLine: 'إجمالي تراكمي مودع بالخزينة',
      icon: ArrowDownToLine,
    },
    {
      id: 'latest-cycle',
      title: isAllocationApproved ? 'أحدث دورة معتمدة' : 'المعتمد للصرف',
      amount: approvedAssistanceTotal,
      contextLine: `${dashboardCycleTitle} • ${formatFundedFamiliesLabel(fundedFamiliesCount)}`,
      icon: CalendarCheck2,
    },
    {
      id: 'disbursed',
      title: 'تم صرفه فعلياً',
      amount: disbursedAssistanceTotal,
      contextLine: formatApprovedCyclesLabel(approvedCyclesCount),
      icon: ArrowUpFromLine,
    },
  ];

  return (
    <section aria-label="موقف الخزينة العام">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-bold text-slate-900">موقف الخزينة العام</h2>
          <span className="text-xs text-slate-400 font-medium">· بالجنيه المصري (ج.م)</span>
        </div>
        <button
          type="button"
          onClick={onOpenDonationBreakdown}
          className="text-xs text-[#005756] font-semibold hover:underline flex items-center gap-1 cursor-pointer"
        >
          <span>عرض سجل التبرعات</span>
          <ChevronLeft size={14} aria-hidden="true" />
        </button>
      </div>

      {/* 4-Card Calm UI Treasury Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Hero Card: Remaining in Treasury */}
        <div className="relative overflow-hidden p-4 sm:p-5 rounded-2xl bg-[#005756] text-white shadow-xs flex flex-col justify-between gap-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-6 -left-6 h-24 w-24 rounded-full bg-white/[0.07]"
          />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Wallet className="w-4 h-4 text-white/80 shrink-0" aria-hidden="true" />
              <span className="text-xs font-medium text-white/85 truncate">
                المتبقي في الخزنة
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenNewDonation}
              title="تسجيل تبرع جديد"
              aria-label="تسجيل تبرع جديد"
              className="h-7 w-7 rounded-lg bg-white/15 hover:bg-white/25 active:scale-95 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="relative z-10 flex items-baseline gap-1.5">
            <span
              className="text-2xl font-bold text-white tabular-nums tracking-tight"
              suppressHydrationWarning
            >
              {netTreasuryBalance.toLocaleString('en-US')}
            </span>
            <span className="text-xs font-medium text-white/80">ج.م</span>
          </div>

          <div className="relative z-10 pt-2.5 border-t border-white/15 flex items-center justify-between gap-2">
            <span className="text-xs text-white/80">موقف السيولة</span>
            <span className="bg-white/15 text-white text-xs px-2.5 py-0.5 rounded-full whitespace-nowrap">
              {netTreasuryBalance >= 0 ? 'جاهزة للصرف' : 'يوجد عجز'}
            </span>
          </div>
        </div>

        {/* 3 Clean White Standard Cards */}
        {standardCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-xs hover:border-slate-300 transition-colors flex flex-col justify-between gap-4"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Icon className="w-4 h-4 text-slate-400 shrink-0" aria-hidden={true} />
                <span className="text-xs font-medium text-slate-500 truncate">
                  {card.title}
                </span>
              </div>

              <div className="flex items-baseline gap-1.5">
                <span
                  className="text-2xl font-bold text-slate-800 tabular-nums tracking-tight"
                  suppressHydrationWarning
                >
                  {card.amount.toLocaleString('en-US')}
                </span>
                <span className="text-xs font-medium text-slate-500">ج.م</span>
              </div>

              <p
                className="pt-2.5 border-t border-slate-100 text-xs text-slate-500 truncate tabular-nums"
                title={card.contextLine}
              >
                {card.contextLine}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
