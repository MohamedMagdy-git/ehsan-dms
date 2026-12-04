'use client';

import React from 'react';
import { ClipboardList } from 'lucide-react';
import type { BeneficiaryCase } from '@/types';
import type { DeliveryProofPreviewTarget } from '@/components/custody/delivery-proof-modal';
import { CaseSurveyQAList } from '@/components/cases/case-survey-qa-list';
import { DetailsLedgerSection } from './details-ledger-section';
import type { LedgerEntry } from './details-types';

interface TabFinancialsSurveyProps {
  currentCase: BeneficiaryCase;
  totalMembersMedicalCost: number;
  beneficiaryLedger: LedgerEntry[];
  fastTrackCount: number;
  canViewPII: boolean;
  onPreviewDeliveryProof: (target: DeliveryProofPreviewTarget) => void;
}

export function TabFinancialsSurvey({
  currentCase,
  totalMembersMedicalCost,
  beneficiaryLedger,
  fastTrackCount,
  canViewPII,
  onPreviewDeliveryProof,
}: TabFinancialsSurveyProps) {
  const hf = currentCase.housingAndFinance;
  const evalAssessment = currentCase.assessment;

  const baseMonthlyIncome = hf?.baseMonthlyIncome ?? currentCase.financials.directIncome ?? 0;
  const additionalMonthlyIncome =
    hf?.additionalMonthlyIncome ??
    (currentCase.financials.indirectIncome || 0) + (currentCase.financials.externalAid || 0);
  const monthlyRent = hf?.monthlyRent ?? 0;
  const monthlyDebts = hf?.monthlyDebtsAndInstallments ?? 0;
  const netFinancialGap = currentCase.financials.netFinancialGap ?? 0;

  return (
    <div className="space-y-5">
      {/* 1. بطاقات المؤشرات المالية + العجز الشهري المحسوب */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 tabular-nums">
        <div className="p-3.5 bg-white border border-slate-200 rounded-xl">
          <span className="text-slate-500 block text-[11px]">الدخل الأساسي الشهري</span>
          <span className="text-base font-bold text-slate-800 mt-1 block">
            {baseMonthlyIncome.toLocaleString('en-US')} ج.م
          </span>
        </div>

        <div className="p-3.5 bg-white border border-slate-200 rounded-xl">
          <span className="text-slate-500 block text-[11px]">الدخل الإضافي الشهري</span>
          <span className="text-base font-bold text-slate-800 mt-1 block">
            {additionalMonthlyIncome.toLocaleString('en-US')} ج.م
          </span>
        </div>

        <div className="p-3.5 bg-white border border-slate-200 rounded-xl">
          <span className="text-slate-500 block text-[11px]">
            الإيجار الشهري ({hf?.housingStatus || 'سكن'})
          </span>
          <span className="text-base font-bold text-slate-800 mt-1 block">
            {monthlyRent.toLocaleString('en-US')} ج.م
          </span>
        </div>

        <div className="p-3.5 bg-white border border-slate-200 rounded-xl">
          <span className="text-slate-500 block text-[11px]">العلاج الشهري للأسرة</span>
          <span className="text-base font-bold text-slate-800 mt-1 block">
            {totalMembersMedicalCost.toLocaleString('en-US')} ج.م
          </span>
        </div>

        <div className="p-3.5 bg-white border border-slate-200 rounded-xl">
          <span className="text-slate-500 block text-[11px]">الأقساط والديون الشهرية</span>
          <span className="text-base font-bold text-slate-800 mt-1 block">
            {monthlyDebts.toLocaleString('en-US')} ج.م
          </span>
        </div>

        <div className="p-3.5 bg-[var(--brand-tint)] border border-[var(--brand-tint-border)] rounded-xl">
          <span className="text-[var(--brand-primary)] font-semibold block text-[11px]">
            العجز الشهري المحسوب
          </span>
          <span className="text-base font-extrabold text-[var(--brand-primary)] mt-1 block">
            {netFinancialGap.toLocaleString('en-US')} ج.م
          </span>
        </div>
      </div>

      {/* 2. تفاصيل الدخل والديون والأملاك والمساعدة المقترحة */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-2.5">
          <div>
            <span className="text-[11px] font-bold text-slate-700 block">مصادر الدخل</span>
            <p className="text-slate-600 mt-0.5 leading-relaxed">
              {hf?.incomeSourcesDescription || 'لا يوجد توصيف مسجل لمصادر الدخل.'}
            </p>
          </div>
          <div className="pt-2 border-t border-slate-100">
            <span className="text-[11px] font-bold text-slate-700 block">الأقساط والديون</span>
            <p className="text-slate-600 mt-0.5 leading-relaxed">
              {hf?.debtsDescription || 'لا توجد ديون أو أقساط شهرية مسجلة.'}
            </p>
          </div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-2.5">
          <div>
            <span className="text-[11px] font-bold text-slate-700 block">أملاك الأسرة</span>
            <p className="font-semibold text-slate-800 mt-0.5">
              {hf?.assets && hf.assets.length > 0 ? hf.assets.join(' · ') : 'لم يتم الفحص بعد'}
            </p>
            {hf?.assetsDescription && (
              <p className="text-slate-600 mt-0.5 leading-relaxed">{hf.assetsDescription}</p>
            )}
          </div>
          <div className="pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between gap-2 tabular-nums">
              <span className="text-[11px] font-bold text-slate-700">المساعدة المقترحة</span>
              <strong className="text-slate-900">
                {(
                  evalAssessment?.estimatedAmount ||
                  currentCase.financials.estimatedAssistanceNeed ||
                  netFinancialGap
                ).toLocaleString('en-US')}{' '}
                ج.م
              </strong>
            </div>
            <p className="text-slate-600 mt-0.5 leading-relaxed">
              {evalAssessment?.assistanceType === 'عينية'
                ? 'مساعدة عينية'
                : `مادية (${evalAssessment?.cashFrequency || 'دورية'})`}
              {evalAssessment?.needDescription ? ` — ${evalAssessment.needDescription}` : ''}
            </p>
          </div>
        </div>
      </div>

      {/* 3. كشف حساب المساعدات المصروفة */}
      <DetailsLedgerSection
        currentCase={currentCase}
        beneficiaryLedger={beneficiaryLedger}
        fastTrackCount={fastTrackCount}
        onPreviewDeliveryProof={onPreviewDeliveryProof}
      />

      {/* 4. تفاصيل البحث الميداني الكاملة (سؤال وجواب) */}
      <div className="space-y-2.5 pt-2 border-t border-slate-200">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-800">
          <ClipboardList size={16} className="text-slate-400" />
          <span>سجل البحث الميداني الموحد</span>
        </div>
        <CaseSurveyQAList caseData={currentCase} canViewPII={canViewPII} />
      </div>
    </div>
  );
}
