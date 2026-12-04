'use client';

import React from 'react';
import { Building, MapPin, ExternalLink, User } from 'lucide-react';
import type { BeneficiaryCase, UnifiedMobileSurveyData } from '@/types';
import type { CoreDocumentsStats, SurveyCompletenessResult } from '@/lib/survey-completeness';
import { ResearcherVoicePlayer } from '@/components/common/researcher-voice-player';
import { ReviewSummaryMetrics } from './review-summary-metrics';
import {
  ReviewModalSections,
  type HouseholdReviewRow,
  type SickMemberEntry,
} from './review-modal-sections';

interface ReviewModalSummaryTabProps {
  caseItem: BeneficiaryCase;
  ms: UnifiedMobileSurveyData;
  surveyComp: SurveyCompletenessResult;
  coreDocs: CoreDocumentsStats;
  effectiveVoiceUrl: string | null;
  effectiveVoiceDuration: number;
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
  onOpenFullSurvey: (filter: 'all' | 'missing') => void;
  onOpenReturnWithMissing: () => void;
  onPreviewDocument: (doc: { title: string; fileName: string }) => void;
}

export function ReviewModalSummaryTab({
  caseItem,
  ms,
  surveyComp,
  coreDocs,
  effectiveVoiceUrl,
  effectiveVoiceDuration,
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
  onOpenFullSurvey,
  onOpenReturnWithMissing,
  onPreviewDocument,
}: ReviewModalSummaryTabProps) {
  const isRentHousing =
    ms.section5.housingType === 'إيجار قديم' || ms.section5.housingType === 'إيجار جديد';

  const effectiveGps =
    ms.section5.gpsLocation
      ? {
          latitude: ms.section5.gpsLocation.lat,
          longitude: ms.section5.gpsLocation.lng,
          mapsUrl: `https://www.google.com/maps?q=${ms.section5.gpsLocation.lat},${ms.section5.gpsLocation.lng}`,
        }
      : caseItem.gpsLocation;

  return (
    <>
      <ResearcherVoicePlayer
        audioUrl={effectiveVoiceUrl}
        durationSeconds={effectiveVoiceDuration}
        researcherName={ms.section1.caseManagerName || caseItem.assignedResearcher}
        transcriptHint={caseItem.notes}
      />

      <ReviewSummaryMetrics
        calculatedGap={calculatedGap}
        householdCount={unifiedHouseholdRows.length}
        coreDocs={coreDocs}
        surveyComp={surveyComp}
        housingType={ms.section5.housingType}
        isRentHousing={isRentHousing}
        rentMonthlyAmount={rentMonthlyAmount}
        onOpenFullSurvey={onOpenFullSurvey}
        onOpenReturnWithMissing={onOpenReturnWithMissing}
      />

      {/* البيانات الإدارية والسكن */}
      <div className="p-4 bg-white rounded-xl border border-slate-200/80 space-y-3">
        <h3 className="text-xs font-bold text-slate-700 flex items-center gap-1.5 border-b border-slate-100 pb-2">
          <Building size={15} className="text-slate-400" />
          <span>البيانات الإدارية وأسباب الاحتياج والحالة السكنية</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div className="space-y-1">
            <span className="text-slate-500 block">أسباب الاحتياج:</span>
            <span className="font-bold text-slate-800">
              {ms.section1.needReasons.join(' · ') || 'غير محدد'}
            </span>
          </div>
          <div className="space-y-1">
            <span className="text-slate-500 block">الرقم القومي لعائل الأسرة:</span>
            <span className="font-bold text-slate-800 tabular-nums">
              {ms.section2.nationalId || caseItem.nationalId || 'غير مسجل'}
            </span>
          </div>
          <div className="space-y-1">
            <span className="text-slate-500 block">رقم المحمول:</span>
            <span className="font-bold text-slate-800 tabular-nums">
              {ms.section2.phone || caseItem.phone || 'غير مسجل'}
            </span>
          </div>
          <div className="space-y-1">
            <span className="text-slate-500 block">طريقة وصول الحالة:</span>
            <span className="font-bold text-slate-800">
              {ms.section1.referralMethod || caseItem.referralSource || 'غير محدد'}
            </span>
          </div>
          <div className="space-y-1">
            <span className="text-slate-500 block">نوع السكن والإيجار:</span>
            <span className="font-bold text-slate-800 tabular-nums">
              {ms.section5.housingType}
              {isRentHousing
                ? ` — ${(Number(ms.section5.monthlyRentAmount) || 0).toLocaleString('en-US')} ج.م/شهر`
                : ''}
            </span>
          </div>
          <div className="space-y-1">
            <span className="text-slate-500 block">وصف السكن:</span>
            <span className="font-semibold text-slate-700">
              {ms.section5.housingDescription || 'غير مسجل'}
            </span>
          </div>
          <div className="space-y-1 sm:col-span-2 lg:col-span-3">
            <span className="text-slate-500 block">العنوان بالتفصيل:</span>
            <span className="font-bold text-slate-800">
              {ms.section5.detailedAddress ||
                `${caseItem.governorate} · ${caseItem.district} · ${caseItem.address}`}
            </span>
          </div>
        </div>

        {typeof effectiveGps?.latitude === 'number' &&
        typeof effectiveGps?.longitude === 'number' ? (
          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-slate-700 font-medium">
              <MapPin size={15} className="text-[var(--brand-primary)] shrink-0" />
              <span className="tabular-nums">
                موقع البيت الجغرافي ({effectiveGps.latitude}, {effectiveGps.longitude})
              </span>
            </div>
            <a
              href={
                effectiveGps.mapsUrl ||
                `https://www.google.com/maps?q=${effectiveGps.latitude},${effectiveGps.longitude}`
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white rounded-lg text-[11px] font-semibold cursor-pointer"
            >
              <span>عرض الموقع على الخريطة</span>
              <ExternalLink size={12} />
            </a>
          </div>
        ) : (
          <div className="pt-2.5 border-t border-slate-100 text-xs text-slate-500 flex items-center gap-2">
            <MapPin size={14} className="text-slate-400" />
            <span>لم تُسجّل إحداثيات GPS في هذه الزيارة</span>
          </div>
        )}
      </div>

      {/* ملخص الحالة والتوصية */}
      <div className="p-4 bg-white rounded-xl border border-slate-200/80 space-y-3 text-xs">
        <h3 className="text-xs font-bold text-slate-700 flex items-center gap-1.5 border-b border-slate-100 pb-2">
          <User size={15} className="text-[var(--brand-primary)]" />
          <span>مختصر وصف الحالة وتوصية الباحث</span>
        </h3>

        <div className="space-y-1">
          <span className="block text-[11px] font-semibold text-slate-500">ملخص وصف الحالة:</span>
          <p className="text-slate-800 font-medium leading-relaxed whitespace-pre-line">
            {ms.section6.caseSummaryDescription || caseItem.caseSummary || 'غير مسجل'}
          </p>
        </div>

        <div className="pt-2.5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <span className="block text-[11px] font-semibold text-slate-500">
              المساعدة المطلوبة والمبلغ المقترح:
            </span>
            <p className="font-bold text-slate-800 tabular-nums">
              {ms.section6.requestedAidKind === 'مادية'
                ? `مساعدة مادية (${ms.section6.financialAidFrequency || 'دورية'}) — ${(
                    Number(ms.section6.proposedFinancialAmount) || 0
                  ).toLocaleString('en-US')} ج.م`
                : `مساعدة عينية — القيمة التقديرية: ${(
                    Number(ms.section6.estimatedInKindValue) || 0
                  ).toLocaleString('en-US')} ج.م`}
            </p>
          </div>
          <div className="space-y-1">
            <span className="block text-[11px] font-semibold text-slate-500">وصف الاحتياج:</span>
            <p className="text-slate-700 font-medium leading-relaxed">
              {ms.section6.needDescription || 'غير مسجل'}
            </p>
          </div>
        </div>
      </div>

      <ReviewModalSections
        caseItem={caseItem}
        ms={ms}
        coreDocs={coreDocs}
        sickMemberEntries={sickMemberEntries}
        unifiedHouseholdRows={unifiedHouseholdRows}
        basicIncome={basicIncome}
        additionalIncome={additionalIncome}
        totalIncome={totalIncome}
        rentMonthlyAmount={rentMonthlyAmount}
        debtsMonthlyAmount={debtsMonthlyAmount}
        totalMedicalMonthlyCost={totalMedicalMonthlyCost}
        totalExpenses={totalExpenses}
        calculatedGap={calculatedGap}
        onPreviewDocument={onPreviewDocument}
      />
    </>
  );
}
