'use client';

import React from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  Landmark,
  Wallet,
} from 'lucide-react';
import {
  formatEgp,
  type CaseDetailViewModel,
  type DetailDocItem,
} from './detail-helpers';

interface FinanceTabProps {
  finance: CaseDetailViewModel['finance'];
}

export function FinanceTab({ finance }: FinanceTabProps) {
  return (
    <div className="space-y-3">
      {/* Clean Calm UI Financial Gap Card (No heavy dark blocks) */}
      <section className="rounded-2xl bg-white border border-slate-200/70 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-slate-600">
            <Wallet size={16} className="text-[#005756] shrink-0" aria-hidden="true" />
            <h3 className="text-xs font-bold text-slate-700">العجز الشهري (الفجوة المالية)</h3>
          </div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F0F7F7] text-[#005756] text-[11px] font-semibold">
            تقييم شهري
          </span>
        </div>

        <p className="text-2xl font-bold text-slate-800 tabular-nums leading-tight">
          {formatEgp(finance.netGap)}
        </p>

        <div className="grid grid-cols-3 gap-2 pt-1">
          <div className="rounded-xl bg-slate-50 p-2.5">
            <span className="text-[11px] text-slate-500 block">إجمالي الدخل</span>
            <span className="tabular-nums text-xs font-bold text-slate-800 mt-0.5 block">
              {formatEgp(finance.totalIncome)}
            </span>
          </div>
          <div className="rounded-xl bg-slate-50 p-2.5">
            <span className="text-[11px] text-slate-500 block">إجمالي المصروفات</span>
            <span className="tabular-nums text-xs font-bold text-slate-800 mt-0.5 block">
              {formatEgp(finance.totalExpenses)}
            </span>
          </div>
          <div className="rounded-xl bg-slate-50 p-2.5">
            <span className="text-[11px] text-slate-500 block">نصيب الفرد</span>
            <span className="tabular-nums text-xs font-bold text-[#005756] mt-0.5 block">
              {formatEgp(finance.perCapitaShare)}
            </span>
          </div>
        </div>
      </section>

      {/* Income Sources Card */}
      <section className="rounded-2xl bg-white border border-slate-200/70 p-4 space-y-2.5">
        <div className="flex items-center gap-2">
          <ArrowDownLeft size={15} className="text-[#005756] shrink-0" aria-hidden="true" />
          <h3 className="text-xs font-bold text-slate-700">مصادر الدخل الشهرية</h3>
        </div>

        <div className="divide-y divide-slate-100 text-xs">
          {finance.incomeItems.map((item) => (
            <div key={item.label} className="py-2.5 first:pt-0 last:pb-0 space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">{item.label}</span>
                <span className="tabular-nums font-bold text-slate-800 shrink-0">
                  {formatEgp(item.amount)}
                </span>
              </div>
              {item.note && (
                <p className="text-[11px] text-slate-500 leading-relaxed">{item.note}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Monthly Expenses & Obligations Card */}
      <section className="rounded-2xl bg-white border border-slate-200/70 p-4 space-y-2.5">
        <div className="flex items-center gap-2">
          <ArrowUpRight size={15} className="text-slate-500 shrink-0" aria-hidden="true" />
          <h3 className="text-xs font-bold text-slate-700">الالتزامات والمصروفات الشهرية</h3>
        </div>

        {finance.expenseItems.length > 0 ? (
          <div className="divide-y divide-slate-100 text-xs">
            {finance.expenseItems.map((item) => (
              <div
                key={item.label}
                className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
              >
                <span className="text-slate-600">{item.label}</span>
                <span className="tabular-nums font-bold text-slate-800 shrink-0">
                  {formatEgp(item.amount)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">لا توجد التزامات شهرية مسجلة.</p>
        )}

        {finance.debtsDescription && (
          <p className="text-[11px] text-slate-500 bg-slate-50 rounded-xl px-3 py-2 leading-relaxed">
            {finance.debtsDescription}
          </p>
        )}
      </section>

      {/* Assets Card */}
      <section className="rounded-2xl bg-white border border-slate-200/70 p-4 space-y-2">
        <div className="flex items-center gap-2">
          <Landmark size={15} className="text-slate-400 shrink-0" aria-hidden="true" />
          <h3 className="text-xs font-bold text-slate-700">الممتلكات والأصول</h3>
        </div>

        {finance.assets.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {finance.assets.map((asset) => (
              <span
                key={asset}
                className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium"
              >
                {asset}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">لا توجد أصول أو ممتلكات مسجلة.</p>
        )}

        {finance.assetsDescription && (
          <p className="text-[11px] text-slate-500 leading-relaxed">{finance.assetsDescription}</p>
        )}
      </section>
    </div>
  );
}

interface DocsTabProps {
  documents: DetailDocItem[];
}

export function DocsTab({ documents }: DocsTabProps) {
  const completedCount = documents.filter((d) => d.present).length;

  if (documents.length === 0) {
    return (
      <div className="rounded-2xl bg-white border border-slate-200/70 p-6 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
        <FileText size={20} className="text-slate-400" aria-hidden="true" />
        <span>لا توجد مستندات مطلوبة مسجلة لهذه الحالة.</span>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between px-1 text-xs text-slate-500">
        <span className="font-semibold text-slate-700">المستندات والمرفقات المطلوبة</span>
        <span className="tabular-nums font-semibold text-[#005756]">
          {completedCount} من {documents.length} مكتمل
        </span>
      </div>

      {documents.map((doc) => (
        <div
          key={doc.id}
          className="rounded-2xl bg-white border border-slate-200/70 px-3.5 py-3 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText size={15} className="text-slate-400 shrink-0" aria-hidden="true" />
            <span className="text-xs font-semibold text-slate-800 truncate">{doc.label}</span>
          </div>

          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 whitespace-nowrap ${
              doc.present
                ? 'bg-[#F0F7F7] text-[#005756]'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            {doc.present ? (
              <CheckCircle2 size={12} aria-hidden="true" />
            ) : (
              <AlertCircle size={12} aria-hidden="true" />
            )}
            <span>{doc.present ? 'مرفق' : 'ناقص'}</span>
          </span>
        </div>
      ))}
    </div>
  );
}
