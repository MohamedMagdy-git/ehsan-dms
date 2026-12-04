'use client';

import React from 'react';
import { Users, HeartPulse } from 'lucide-react';
import type { BeneficiaryCase, MemberProfile } from '@/types';
import { isReportWithinSixMonths } from '@/lib/survey-completeness';

interface TabFamilyHealthProps {
  currentCase: BeneficiaryCase;
  members: MemberProfile[];
  canViewPII: boolean;
}

function getMemberRelationLabel(m: MemberProfile): string {
  if (m.role === 'head') return 'عائل الأسرة';
  if (m.role === 'child') return 'ابن / ابنة';
  return m.relation || 'قريب مقيم';
}

export function TabFamilyHealth({
  currentCase,
  members,
  canViewPII,
}: TabFamilyHealthProps) {
  const adultCount = members.filter((m) => !m.isMinor && m.age >= 18).length;
  const minorCount = members.filter((m) => m.isMinor || m.age < 18).length;
  const sickMembers = members.filter((m) => Boolean(m.medical?.hasDisease));
  const totalMedicalCost =
    sickMembers.length > 0
      ? sickMembers.reduce((sum, m) => sum + (m.medical?.monthlyTreatmentCost || 0), 0)
      : currentCase.financials?.medicalExpenses || 0;

  return (
    <div className="space-y-4">
      {/* Unified Calm Summary Bar */}
      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600">
          <span className="font-bold text-slate-800 inline-flex items-center gap-1.5">
            <Users size={15} className="text-slate-400" />
            <span>أفراد الأسرة: {members.length}</span>
          </span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span>البالغون: {adultCount}</span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span>القُصّر: {minorCount}</span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span>الحالات المرضية: {sickMembers.length}</span>
        </div>

        <div className="inline-flex items-center gap-1.5 font-bold text-[var(--brand-primary)]">
          <HeartPulse size={15} className="shrink-0" />
          <span>إجمالي العلاج الشهري: {totalMedicalCost.toLocaleString('en-US')} ج.م</span>
        </div>
      </div>

      {/* Unified Household & Health Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs border-collapse min-w-[680px]">
            <thead>
              <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 text-[11px] font-semibold">
                <th className="py-3 px-3.5">الاسم والصلة</th>
                <th className="py-3 px-3">السن</th>
                <th className="py-3 px-3">الحالة الاجتماعية والتعليم</th>
                <th className="py-3 px-3">العمل والقدرة</th>
                <th className="py-3 px-3">الحالة الصحية</th>
                <th className="py-3 px-3.5 whitespace-nowrap">تكلفة العلاج</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {members.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    لا توجد بيانات أفراد مسجلين في هذا الملف
                  </td>
                </tr>
              ) : (
                members.map((m) => {
                  const isMinor = m.isMinor || m.age < 18;
                  const relationLabel = getMemberRelationLabel(m);
                  const hasDisease = Boolean(m.medical?.hasDisease);
                  const treatmentCost = m.medical?.monthlyTreatmentCost || 0;
                  const isRecentReport = hasDisease
                    ? isReportWithinSixMonths(m.medical?.reportDate)
                    : true;
                  const maskedNid = m.nationalId
                    ? canViewPII
                      ? m.nationalId
                      : `${m.nationalId.slice(0, 5)}*********`
                    : null;

                  return (
                    <tr key={m.id} className="hover:bg-slate-50/60 align-top">
                      <td className="py-3 px-3.5 space-y-0.5">
                        <div className="font-bold text-slate-900">{m.fullName}</div>
                        <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1.5">
                          <span>{relationLabel}</span>
                          {maskedNid && (
                            <>
                              <span className="text-slate-300" aria-hidden="true">·</span>
                              <span className="tabular-nums">{maskedNid}</span>
                            </>
                          )}
                          {m.isExpat && (
                            <>
                              <span className="text-slate-300" aria-hidden="true">·</span>
                              <span className="text-amber-700 font-semibold">مغترب</span>
                            </>
                          )}
                        </div>
                        {m.isExpat && m.expatDescription && (
                          <div className="text-[11px] text-slate-500 pt-0.5">
                            الغربة: {m.expatDescription}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 tabular-nums whitespace-nowrap">
                        <span className="font-semibold text-slate-800">{m.age} سنة</span>
                        <span className="block text-[11px] text-slate-400">
                          {isMinor ? 'قاصر' : 'بالغ'}
                        </span>
                      </td>

                      <td className="py-3 px-3 space-y-0.5">
                        <div className="font-medium text-slate-800">
                          {m.maritalStatus || (isMinor ? 'أعزب/عزباء' : 'غير محدد')}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {m.educationLevel || 'غير محدد'}
                        </div>
                      </td>

                      <td className="py-3 px-3 space-y-0.5">
                        <div className="font-medium text-slate-800">
                          {m.workAbility || (isMinor ? 'قاصر' : 'غير محدد')}
                        </div>
                        {m.currentJob && (
                          <div className="text-[11px] text-slate-500">{m.currentJob}</div>
                        )}
                      </td>

                      <td className="py-3 px-3 space-y-1 max-w-[240px]">
                        {hasDisease ? (
                          <>
                            <div className="font-semibold text-slate-800">
                              {(m.medical?.diseases || []).join('، ') || 'حالة مرضية'}
                            </div>
                            {m.medical?.description && (
                              <p className="text-[11px] text-slate-600 leading-relaxed">
                                {m.medical.description}
                              </p>
                            )}
                            <div className="text-[11px] text-slate-500 tabular-nums">
                              {m.medical?.coverage || 'بدون تغطية'} · التقرير:{' '}
                              <span
                                className={
                                  isRecentReport
                                    ? 'text-[var(--brand-primary)] font-semibold'
                                    : 'text-amber-700 font-semibold'
                                }
                              >
                                {m.medical?.reportDate || 'غير مسجل'}
                              </span>
                            </div>
                          </>
                        ) : (
                          <span className="text-slate-500">سليم صحياً</span>
                        )}
                      </td>

                      <td className="py-3 px-3.5 tabular-nums whitespace-nowrap font-bold text-slate-800">
                        {hasDisease ? `${treatmentCost.toLocaleString('en-US')} ج.م/شهر` : '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
