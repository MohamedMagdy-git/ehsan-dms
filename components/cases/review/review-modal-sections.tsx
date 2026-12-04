'use client';

import React from 'react';
import { HeartPulse, Wallet, Users } from 'lucide-react';
import type { BeneficiaryCase, UnifiedMobileSurveyData } from '@/types';
import type { CoreDocumentsStats } from '@/lib/survey-completeness';
import { ReviewModalDocsAudit } from './review-modal-docs-audit';

export interface SickMemberEntry {
  memberLabel: string;
  diseasesText: string;
  description: string;
  monthlyCost: number;
  coverage: string;
  reportDate: string;
}

export interface HouseholdReviewRow {
  id: string;
  relation: string;
  name: string;
  maritalStatus: string;
  age: number;
  education: string;
  workAbility: string;
  job: string;
}

interface ReviewModalSectionsProps {
  caseItem: BeneficiaryCase;
  ms: UnifiedMobileSurveyData;
  coreDocs: CoreDocumentsStats;
  sickMemberEntries: SickMemberEntry[];
  unifiedHouseholdRows: HouseholdReviewRow[];
  basicIncome: number;
  additionalIncome: number;
  totalIncome: number;
  rentMonthlyAmount: number;
  debtsMonthlyAmount: number;
  totalMedicalMonthlyCost: number;
  totalExpenses: number;
  calculatedGap: number;
  onPreviewDocument: (doc: { title: string; fileName: string }) => void;
}

export function ReviewModalSections({
  caseItem,
  ms,
  coreDocs,
  sickMemberEntries,
  unifiedHouseholdRows,
  basicIncome,
  additionalIncome,
  totalIncome,
  rentMonthlyAmount,
  debtsMonthlyAmount,
  totalMedicalMonthlyCost,
  totalExpenses,
  calculatedGap,
  onPreviewDocument,
}: ReviewModalSectionsProps) {
  return (
    <>
      <div className="p-4 bg-white rounded-xl border border-slate-200/80 space-y-3 text-xs">
        <h3 className="text-xs font-bold text-slate-700 flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="flex items-center gap-1.5">
            <HeartPulse size={15} className="text-slate-400" />
            <span>الحالة المرضية والتغطية الصحية بالأسرة</span>
          </span>
          <span className="text-xs font-bold text-slate-800 tabular-nums">
            إجمالي العلاج: {totalMedicalMonthlyCost.toLocaleString('en-US')} ج.م/شهر
          </span>
        </h3>

        {sickMemberEntries.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {sickMemberEntries.map((entry, idx) => (
              <div key={idx} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-800">
                    {entry.memberLabel} — {entry.diseasesText}
                  </span>
                  <span className="font-bold text-slate-800 tabular-nums">
                    {entry.monthlyCost.toLocaleString('en-US')} ج.م / شهر
                  </span>
                </div>
                <p className="text-slate-600 leading-relaxed">{entry.description}</p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 tabular-nums">
                  <span>التغطية الصحية: {entry.coverage}</span>
                  <span>·</span>
                  <span>تاريخ آخر تقرير طبي: {entry.reportDate}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-slate-500">لا توجد حالات مرضية مزمنة أو إعاقات مسجلة بالأسرة.</p>
        )}
      </div>

      <div className="p-4 bg-white rounded-xl border border-slate-200/80 space-y-3">
        <h3 className="text-xs font-bold text-slate-700 flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="flex items-center gap-1.5">
            <Wallet size={15} className="text-slate-400" />
            <span>الدخل والالتزامات والأملاك</span>
          </span>
          <span className="text-xs font-bold text-[var(--brand-primary)] tabular-nums">
            العجز الشهري المحسوب: {calculatedGap.toLocaleString('en-US')} ج.م
          </span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1.5">
            <span className="font-bold text-slate-800 block text-[11px]">الدخل الشهري:</span>
            <div className="flex justify-between text-slate-600">
              <span>الدخل الأساسي:</span>
              <span className="font-bold tabular-nums text-slate-800">
                {basicIncome.toLocaleString('en-US')} ج.م
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>الدخل الإضافي:</span>
              <span className="font-bold tabular-nums text-slate-800">
                {additionalIncome.toLocaleString('en-US')} ج.م
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200/80 pt-1.5 font-bold text-slate-900">
              <span>إجمالي الدخل:</span>
              <span className="tabular-nums">{totalIncome.toLocaleString('en-US')} ج.م</span>
            </div>
            {ms.section5.incomeSourcesDescription && (
              <p className="text-[11px] text-slate-500 pt-1">
                المصادر: {ms.section5.incomeSourcesDescription}
              </p>
            )}
          </div>

          <div className="space-y-1.5 sm:border-r sm:border-slate-200/80 sm:pr-4">
            <span className="font-bold text-slate-800 block text-[11px]">الالتزامات الشهرية:</span>
            <div className="flex justify-between text-slate-600">
              <span>الإيجار الشهري:</span>
              <span className="font-bold tabular-nums text-slate-800">
                {rentMonthlyAmount.toLocaleString('en-US')} ج.م
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>الأقساط والديون:</span>
              <span className="font-bold tabular-nums text-slate-800">
                {debtsMonthlyAmount.toLocaleString('en-US')} ج.م
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>العلاج والأدوية:</span>
              <span className="font-bold tabular-nums text-slate-800">
                {totalMedicalMonthlyCost.toLocaleString('en-US')} ج.م
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200/80 pt-1.5 font-bold text-slate-900">
              <span>إجمالي الالتزامات:</span>
              <span className="tabular-nums">{totalExpenses.toLocaleString('en-US')} ج.م</span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="space-y-1">
            <span className="text-slate-500 block text-[11px] font-semibold">الأفراد المغتربون:</span>
            {ms.section5.hasExpatMember && ms.section5.expatMembers.length > 0 ? (
              ms.section5.expatMembers.map((ex, i) => (
                <p key={i} className="text-slate-800 font-medium leading-relaxed">
                  {ex.memberName} ({ex.memberRelation}):{' '}
                  <span className="text-slate-600 font-normal">
                    {ex.expatSituationDescription || 'بدون وصف'}
                  </span>
                </p>
              ))
            ) : (
              <span className="font-semibold text-slate-700">لا يوجد فرد مغترب</span>
            )}
          </div>

          <div className="space-y-1">
            <span className="text-slate-500 block text-[11px] font-semibold">تفاصيل الديون:</span>
            <span className="font-medium text-slate-700">
              {ms.section5.debtsDescription || 'لا توجد ديون مسجلة'}
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-slate-500 block text-[11px] font-semibold">أملاك الأسرة:</span>
            <span className="font-bold text-slate-800 block">
              {ms.section5.ownedAssets.join(' · ') || 'لا يوجد'}
            </span>
            {ms.section5.assetsDescription && (
              <span className="text-[11px] text-slate-600 block">{ms.section5.assetsDescription}</span>
            )}
          </div>
        </div>
      </div>

      <div className="p-4 bg-white rounded-xl border border-slate-200/80 space-y-3">
        <h3 className="text-xs font-bold text-slate-700 flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="flex items-center gap-1.5">
            <Users size={15} className="text-slate-400" />
            <span>جدول أفراد الأسرة ({unifiedHouseholdRows.length})</span>
          </span>
          <span className="text-[11px] text-slate-400 font-normal">
            العائل + الأبناء + الأفراد المقيمون
          </span>
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 text-[11px]">
                <th className="py-2 px-2.5 font-bold">الصلة</th>
                <th className="py-2 px-2.5 font-bold">الاسم</th>
                <th className="py-2 px-2 font-bold">الحالة الاجتماعية</th>
                <th className="py-2 px-2 font-bold">السن</th>
                <th className="py-2 px-2 font-bold">التعليم</th>
                <th className="py-2 px-2 font-bold">القدرة على العمل</th>
                <th className="py-2 px-2 font-bold">العمل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
              {unifiedHouseholdRows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="py-2 px-2.5 text-slate-600">{row.relation}</td>
                  <td className="py-2 px-2.5 font-bold text-slate-900">{row.name}</td>
                  <td className="py-2 px-2">{row.maritalStatus}</td>
                  <td className="py-2 px-2 tabular-nums">
                    {row.age} سنة ({row.age < 18 ? 'قاصر' : 'بالغ'})
                  </td>
                  <td className="py-2 px-2">{row.education}</td>
                  <td className="py-2 px-2">{row.workAbility}</td>
                  <td className="py-2 px-2">{row.job}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ReviewModalDocsAudit
        caseItem={caseItem}
        coreDocs={coreDocs}
        onPreviewDocument={onPreviewDocument}
      />
    </>
  );
}
