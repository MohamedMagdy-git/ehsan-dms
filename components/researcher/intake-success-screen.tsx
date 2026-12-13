'use client';

import React from 'react';
import { Check, Home } from 'lucide-react';

export interface IntakeSuccessScreenProps {
  headName?: string;
  caseCode: string;
  isOffline: boolean;
  onStartNewCase: () => void;
  onReturnHome: () => void;
}

export function IntakeSuccessScreen({
  headName,
  caseCode,
  isOffline,
  onStartNewCase,
  onReturnHome,
}: IntakeSuccessScreenProps) {
  const trimmedName = headName?.trim() ?? '';
  const familyLabel = trimmedName ? `أسرة ${trimmedName}` : 'أسرة مسجلة';
  const heading = isOffline ? 'تم حفظ الحالة للإرسال' : 'تم إرسال الحالة';
  const subtitle = isOffline
    ? 'لا يوجد اتصال بالإنترنت حالياً، وسيتم إرسالها تلقائياً فور عودة الشبكة.'
    : 'شكراً لك، تم إرسال الدراسة إلى إدارة المؤسسة للمراجعة.';
  const statusBadge = isOffline ? 'بانتظار المزامنة' : 'بانتظار المراجعة';

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-white px-5 py-8 flex flex-col justify-between gap-8"
    >
      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="w-full max-w-sm space-y-6 text-center">
          <div className="space-y-4">
            <div className="w-20 h-20 rounded-full bg-[#005756] text-white flex items-center justify-center mx-auto">
              <Check size={36} strokeWidth={2.6} aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-slate-900">{heading}</h1>
              <p className="text-sm text-slate-500 leading-relaxed">{subtitle}</p>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-5 text-center space-y-2.5">
            <p className="text-xs text-slate-500">{familyLabel}</p>
            <p className="text-base font-bold text-slate-800 tabular-nums">
              رقم الحالة: {caseCode}
            </p>
            <div className="pt-0.5">
              <span className="inline-flex items-center rounded-full bg-white border border-slate-200 px-3 py-1 text-xs font-medium text-[#005756]">
                {statusBadge}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="w-full max-w-sm mx-auto space-y-2.5">
        <button
          type="button"
          onClick={onStartNewCase}
          className="w-full h-12 rounded-2xl bg-[#005756] hover:bg-[#004746] text-white text-sm font-bold inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25"
        >
          <span>+ بدء حالة جديدة</span>
        </button>

        <button
          type="button"
          onClick={onReturnHome}
          className="w-full h-12 rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25"
        >
          <Home size={16} aria-hidden="true" />
          <span>العودة للرئيسية</span>
        </button>
      </div>
    </div>
  );
}
