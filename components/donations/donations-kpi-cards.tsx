'use client';

import React from 'react';
import { MoneyDisplay } from '@/components/common/money-display';

interface DonationsKpiCardsProps {
  netTreasuryBalance: number;
  receivedDonationsTotal: number;
  pledgedDonationsTotal: number;
  totalCount: number;
  receivedCount: number;
  pledgedCount: number;
}

export function DonationsKpiCards({
  netTreasuryBalance,
  receivedDonationsTotal,
  pledgedDonationsTotal,
  totalCount,
  receivedCount,
  pledgedCount,
}: DonationsKpiCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Card 1: Available Treasury Balance */}
      <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-none flex flex-col justify-between hover:border-slate-300 transition-colors">
        <div>
          <span className="text-xs font-semibold text-slate-700 block">
            الرصيد المتاح بالخزينة
          </span>
          <span className="text-[11px] text-slate-500 block mt-0.5">
            السيولة المتاحة حالياً
          </span>
        </div>
        <div className="mt-3">
          <MoneyDisplay
            amount={netTreasuryBalance}
            size="xl"
            variant={netTreasuryBalance > 0 ? 'teal' : 'neutral'}
            numberClassName={netTreasuryBalance > 0 ? 'text-[#005756]' : 'text-slate-700'}
          />
          <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span
              className={
                netTreasuryBalance > 0
                  ? 'text-[#005756] font-semibold'
                  : 'text-slate-500 font-semibold'
              }
            >
              {netTreasuryBalance > 0
                ? 'جاهز للصرف'
                : netTreasuryBalance < 0
                  ? 'عجز بالخزينة'
                  : 'الرصيد فارغ'}
            </span>
            <span>بعد خصم المنصرف</span>
          </div>
        </div>
      </div>

      {/* Card 2: Received in Treasury */}
      <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-none flex flex-col justify-between hover:border-slate-300 transition-colors">
        <div>
          <span className="text-xs font-semibold text-slate-700 block">
            المستلم بالخزينة
          </span>
          <span className="text-[11px] text-slate-500 block mt-0.5">
            تبرعات دخلت الخزينة فعلياً
          </span>
        </div>
        <div className="mt-3">
          <MoneyDisplay
            amount={receivedDonationsTotal}
            size="xl"
            variant="neutral"
            numberClassName="text-slate-800"
          />
          <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>حالة السيولة</span>
            <span className="text-slate-700 font-semibold">خزينة موحدة</span>
          </div>
        </div>
      </div>

      {/* Card 3: Pledged Pending Collection */}
      <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-none flex flex-col justify-between hover:border-slate-300 transition-colors">
        <div>
          <span className="text-xs font-semibold text-slate-700 block">
            تعهدات قيد التحصيل
          </span>
          <span className="text-[11px] text-slate-500 block mt-0.5">
            مبالغ منتظرة لم تُودع بعد
          </span>
        </div>
        <div className="mt-3">
          <MoneyDisplay
            amount={pledgedDonationsTotal}
            size="xl"
            variant="neutral"
            numberClassName="text-slate-800"
          />
          <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>الإدراج بالصرف</span>
            <span className="text-slate-600 font-medium">بعد الإيداع الفعلي</span>
          </div>
        </div>
      </div>

      {/* Card 4: Total Recorded Transactions */}
      <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-none flex flex-col justify-between hover:border-slate-300 transition-colors">
        <div>
          <span className="text-xs font-semibold text-slate-700 block">
            عدد حركات التبرع
          </span>
          <span className="text-[11px] text-slate-500 block mt-0.5">
            إجمالي السجلات المسجلة
          </span>
        </div>
        <div className="mt-3">
          <div className="flex items-baseline gap-1.5 tabular-nums">
            <span className="text-2xl font-bold tracking-tight text-slate-800">
              {totalCount}
            </span>
            <span className="text-xs text-slate-500 font-normal">حركة</span>
          </div>
          <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
            <span>تفصيل السجلات</span>
            <span className="text-slate-700 font-semibold">
              {receivedCount} مستلمة · {pledgedCount} قيد التحصيل
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
