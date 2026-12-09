'use client';

import React, { useMemo, useState } from 'react';
import { Check, CheckCircle2, ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { formatCaseCode } from '@/lib/case-code';
import { Case, ChecklistItem } from '@/types/field-case';

export interface CaseChecklistProps {
  caseData: Case;
  items: ChecklistItem[];
  onBack: () => void;
  onFixItem?: (itemCode: string) => void;
  hideHeader?: boolean;
}

type ChecklistFilter = 'all' | 'missing';

export function CaseChecklist({
  caseData,
  items,
  onBack,
  onFixItem,
  hideHeader = false,
}: CaseChecklistProps) {
  const [filterMode, setFilterMode] = useState<ChecklistFilter>('all');

  const { metCount, missingCount, percent, visibleItems } = useMemo(() => {
    const total = items.length;
    const met = items.filter((item) => item.met).length;
    const missing = total - met;
    const pct = total > 0 ? Math.round((met / total) * 100) : 0;
    const filtered = filterMode === 'missing' ? items.filter((item) => !item.met) : items;
    return { metCount: met, missingCount: missing, percent: pct, visibleItems: filtered };
  }, [filterMode, items]);

  return (
    <div dir="rtl" className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {!hideHeader && (
        <header className="sticky top-0 z-30 h-12 px-3 bg-white/85 backdrop-blur-md border-b border-slate-200/70 grid grid-cols-[36px_1fr_36px] items-center">
          <button
            type="button"
            onClick={onBack}
            aria-label="رجوع"
            className="w-9 h-9 rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-700 transition-all duration-150 ease-out active:scale-95 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25"
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>
          <div className="flex items-center justify-center gap-1.5 min-w-0">
            <h1 className="text-sm font-bold text-slate-800 truncate">قائمة المستندات</h1>
            <span aria-hidden="true" className="text-slate-300 shrink-0">·</span>
            <span className="font-mono text-sm font-bold text-slate-800 shrink-0">{formatCaseCode(caseData.caseNo)}</span>
          </div>
          <span aria-hidden="true" className="w-9" />
        </header>
      )}

      <main className="flex-1 px-4 pt-4 pb-10 space-y-4">
        {/* Crisp White Completion Ring Summary Card */}
        <section
          aria-label="اكتمال بنود الملف"
          className="bg-white rounded-xl border border-slate-200/80 p-4 flex items-center justify-between gap-4"
        >
          <div className="min-w-0 flex-1 space-y-1">
            <h2 className="text-sm font-bold text-slate-900 truncate">
              {caseData.form.head.fullName}
            </h2>
            <p className="text-xs text-slate-500">اكتمال البنود والمستندات</p>
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-600 tabular-nums pt-0.5">
              <span className="font-semibold text-[#005756]">{metCount} مستوفى</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-slate-700">{missingCount} ناقص</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-500">إجمالي {items.length}</span>
            </div>
          </div>

          <div
            aria-label={`نسبة اكتمال البنود ${percent}%`}
            className="relative w-14 h-14 shrink-0 flex items-center justify-center"
          >
            <svg viewBox="0 0 36 36" className="w-14 h-14 -rotate-90" aria-hidden="true">
              <circle cx="18" cy="18" r="15" fill="none" stroke="#e2e8f0" strokeWidth="3" />
              <circle
                cx="18"
                cy="18"
                r="15"
                fill="none"
                stroke="#005756"
                strokeWidth="3"
                strokeDasharray="94.2"
                strokeDashoffset={94.2 - (94.2 * percent) / 100}
                strokeLinecap="round"
              />
            </svg>
            <span className="absolute tabular-nums text-xs font-bold text-slate-900">
              {percent}%
            </span>
          </div>
        </section>

        {/* Frosted Glass Filter Switcher with Sliding Active Indicator */}
        <div
          role="tablist"
          aria-label="تصفية قائمة البنود"
          className="bg-white/85 backdrop-blur-md border border-slate-200/80 rounded-xl p-1"
        >
          <div className="relative grid grid-cols-2">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-0 right-0 w-1/2 rounded-lg bg-[#005756] shadow-xs transition-all duration-200 ease-out motion-reduce:transition-none ${
                filterMode === 'all' ? 'translate-x-0' : '-translate-x-full'
              }`}
            />
            <button
              type="button"
              role="tab"
              aria-selected={filterMode === 'all'}
              onClick={() => setFilterMode('all')}
              className={`relative z-10 min-h-[44px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all duration-150 ease-out active:scale-95 cursor-pointer whitespace-nowrap select-none ${
                filterMode === 'all' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>الكل</span>
              <span
                className={`tabular-nums px-1.5 py-0.5 rounded-md text-[11px] font-bold transition-colors duration-200 ${
                  filterMode === 'all' ? 'bg-white/15 text-white' : 'bg-slate-100/80 text-slate-700'
                }`}
              >
                {items.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={filterMode === 'missing'}
              onClick={() => setFilterMode('missing')}
              className={`relative z-10 min-h-[44px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all duration-150 ease-out active:scale-95 cursor-pointer whitespace-nowrap select-none ${
                filterMode === 'missing' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>النواقص فقط</span>
              <span
                className={`tabular-nums px-1.5 py-0.5 rounded-md text-[11px] font-bold transition-colors duration-200 ${
                  filterMode === 'missing'
                    ? 'bg-white/15 text-white'
                    : 'bg-slate-100/80 text-slate-700'
                }`}
              >
                {missingCount}
              </span>
            </button>
          </div>
        </div>

        {/* All Items Completed Banner (Calm Brand Tint) */}
        {items.length > 0 && missingCount === 0 && (
          <div className="rounded-xl bg-[#F0F7F7] border border-[#CCE0E0]/80 p-4 flex items-start gap-3 text-[#005756]">
            <CheckCircle2 size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5 text-xs">
              <p className="font-bold">اكتمال جميع البنود</p>
              <p className="text-slate-700 leading-relaxed">
                جميع البنود والمستندات مكتملة والملف جاهز للمراجعة.
              </p>
            </div>
          </div>
        )}

        {/* 23 Audit Checklist Items */}
        <div className="space-y-2.5">
          {visibleItems.map((item) => {
            const canFix = !item.met && typeof onFixItem === 'function';

            if (item.met) {
              return (
                <div
                  key={item.code}
                  className="w-full rounded-xl bg-white border border-slate-200/80 p-3.5 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#F0F7F7] text-[#005756] flex items-center justify-center shrink-0 mt-0.5">
                      <FileText size={16} aria-hidden="true" />
                    </div>
                    <div className="min-w-0 text-right space-y-0.5">
                      <span className="tabular-nums text-[11px] font-semibold text-slate-500 block">
                        {item.code}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 leading-snug">
                        {item.label}
                      </h3>
                      {item.note && (
                        <p className="text-xs text-slate-500 leading-relaxed">{item.note}</p>
                      )}
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F0F7F7] text-[#005756] border border-[#CCE0E0]/80 text-[11px] font-semibold shrink-0 whitespace-nowrap self-center">
                    <Check size={12} strokeWidth={2.4} aria-hidden="true" />
                    <span>مستوفى</span>
                  </span>
                </div>
              );
            }

            const missingBody = (
              <div className="flex items-start justify-between gap-3 w-full">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white border border-slate-200/80 text-slate-400 flex items-center justify-center shrink-0 mt-0.5">
                    <FileText size={16} aria-hidden="true" />
                  </div>
                  <div className="min-w-0 text-right space-y-0.5">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 tabular-nums">
                      <span className="font-semibold">{item.code}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-slate-700">ناقص</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">{item.label}</h3>
                    {item.note && (
                      <p className="text-xs text-slate-500 leading-relaxed">{item.note}</p>
                    )}
                  </div>
                </div>

                {canFix && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#005756] shrink-0 self-center whitespace-nowrap">
                    <span>استكمال</span>
                    <ChevronLeft size={14} aria-hidden="true" />
                  </span>
                )}
              </div>
            );

            return canFix ? (
              <button
                key={item.code}
                type="button"
                onClick={() => onFixItem(item.code)}
                className="w-full min-h-[60px] rounded-xl bg-slate-50/80 border border-slate-200/80 hover:border-slate-300 text-slate-800 p-3.5 text-right transition-all duration-150 ease-out active:scale-[0.985] cursor-pointer select-none active:bg-slate-100/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25"
              >
                {missingBody}
              </button>
            ) : (
              <div
                key={item.code}
                className="w-full min-h-[60px] rounded-xl bg-slate-50/80 border border-slate-200/80 text-slate-800 p-3.5"
              >
                {missingBody}
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
