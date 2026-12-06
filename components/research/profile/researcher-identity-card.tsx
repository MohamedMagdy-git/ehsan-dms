'use client';

import React from 'react';
import { Phone, Mail, Calendar, Pencil, UserX, UserCheck } from 'lucide-react';
import type { ResearcherProfile } from '@/types';
import { formatArabicCaseCount, getAvatarInitial } from './researcher-profile-helpers';

interface ResearcherIdentityCardProps {
  currentResearcher: ResearcherProfile;
  isResearcherRole: boolean;
  isCurrentInactive: boolean;
  coverageDistricts: string[];
  totalVisitsCount: number;
  researcherVisitsCount: number;
  activeAssignedCasesCount: number;
  needsRevisionCount: number;
  firstVisitPendingCount: number;
  overdueCount: number;
  updateIntervalDays: number;
  onTimeCasesCount: number;
  commitmentRate: number;
  onEdit: () => void;
  onReactivate: () => void;
  onRequestDeactivate: () => void;
}

export function ResearcherIdentityCard({
  currentResearcher,
  isResearcherRole,
  isCurrentInactive,
  coverageDistricts,
  totalVisitsCount,
  researcherVisitsCount,
  activeAssignedCasesCount,
  needsRevisionCount,
  firstVisitPendingCount,
  overdueCount,
  updateIntervalDays,
  onTimeCasesCount,
  commitmentRate,
  onEdit,
  onReactivate,
  onRequestDeactivate,
}: ResearcherIdentityCardProps) {
  return (
    <section className="bg-white rounded-xl border border-slate-200/80 shadow-none overflow-hidden">
      <div className="p-4 sm:p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-3.5 sm:gap-5">
        <div className="flex items-start gap-3.5 sm:gap-4 min-w-0 flex-1">
          <div
            className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center font-bold text-lg sm:text-xl shrink-0 select-none ${
              isCurrentInactive
                ? 'bg-slate-200 text-slate-600'
                : 'bg-[var(--brand-primary)] text-white'
            }`}
            aria-hidden="true"
          >
            {getAvatarInitial(currentResearcher.name)}
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                {currentResearcher.name}
              </h2>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">·</span>
              <span className="text-xs font-medium text-slate-500">
                {currentResearcher.roleTitle}
              </span>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                  isCurrentInactive
                    ? 'bg-slate-100 text-slate-600 border-slate-200/80'
                    : 'bg-slate-50 text-slate-600 border-slate-200/70'
                }`}
              >
                {isCurrentInactive ? 'حساب موقوف مؤقتاً' : 'باحث نشط'}
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
              {currentResearcher.bio}
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Phone size={13} className="text-slate-400 shrink-0" />
                <span dir="ltr">{currentResearcher.phone}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <Mail size={13} className="text-slate-400 shrink-0" />
                <span className="truncate" dir="ltr">{currentResearcher.email}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar size={13} className="text-slate-400 shrink-0" />
                <span>تاريخ الانضمام: {currentResearcher.joinedDate}</span>
              </span>
            </div>
          </div>
        </div>

        <div className="lg:max-w-xs lg:text-left pt-2.5 lg:pt-0 border-t lg:border-t-0 border-slate-100 shrink-0 flex flex-col lg:items-end justify-between gap-2.5">
          <div className="space-y-0.5">
            <span className="text-[11px] font-semibold text-slate-400 block">
              مناطق التغطية الميدانية
            </span>
            <p className="text-xs font-medium text-slate-700 leading-relaxed">
              {coverageDistricts.join(' · ')}
            </p>
          </div>

          {!isResearcherRole ? (
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 shadow-none text-xs font-medium transition-colors cursor-pointer"
              >
                <Pencil size={13} className="text-slate-400 shrink-0" />
                <span>تعديل البيانات</span>
              </button>

              {isCurrentInactive ? (
                <button
                  type="button"
                  onClick={onReactivate}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#005756] hover:bg-[#004746] text-white shadow-none text-xs font-semibold transition-colors cursor-pointer"
                >
                  <UserCheck size={13} className="shrink-0" />
                  <span>إعادة التفعيل</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onRequestDeactivate}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200 hover:border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-800 shadow-none text-xs font-medium transition-colors cursor-pointer"
                >
                  <UserX size={13} className="text-slate-400 shrink-0" />
                  <span>إيقاف الحساب</span>
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 shadow-none text-xs font-medium transition-colors cursor-pointer"
              >
                <Pencil size={13} className="text-slate-400 shrink-0" />
                <span>تعديل ملفي الشخصي</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-slate-200/80 bg-slate-200/80 grid grid-cols-2 lg:grid-cols-4 gap-px">
        <div className="bg-white p-3.5 sm:p-5 space-y-1">
          <span className="text-xs font-medium text-slate-500 block">إجمالي الزيارات</span>
          <span className="text-xl sm:text-2xl font-bold tabular-nums text-slate-900 block">
            {totalVisitsCount.toLocaleString('en-US')}
          </span>
          <span className="text-[11px] text-slate-500 tabular-nums block">
            منها {researcherVisitsCount} في السجل الحالي
          </span>
        </div>

        <div className="bg-white p-3.5 sm:p-5 space-y-1">
          <span className="text-xs font-medium text-slate-500 block">حالات تحت المتابعة</span>
          <span className="text-xl sm:text-2xl font-bold tabular-nums text-slate-900 block">
            {activeAssignedCasesCount.toLocaleString('en-US')}
          </span>
          <span
            className={`text-[11px] block ${
              needsRevisionCount > 0 ? 'text-amber-700 font-medium' : 'text-slate-500'
            }`}
          >
            {needsRevisionCount > 0
              ? formatArabicCaseCount(
                  needsRevisionCount,
                  'تحتاج استكمال بيانات',
                  'تحتاجان استكمال بيانات',
                  'تحتاج استكمال بيانات'
                )
              : firstVisitPendingCount > 0
              ? formatArabicCaseCount(
                  firstVisitPendingCount,
                  'بانتظار الزيارة الأولى',
                  'بانتظار الزيارة الأولى',
                  'بانتظار الزيارة الأولى'
                )
              : 'كل الملفات مستقرة'}
          </span>
        </div>

        <div className="bg-white p-3.5 sm:p-5 space-y-1">
          <span className="text-xs font-medium text-slate-500 block">تحتاج تحديث بيانات</span>
          <span
            className={`text-xl sm:text-2xl font-bold tabular-nums block ${
              overdueCount > 0 ? 'text-amber-700' : 'text-slate-900'
            }`}
          >
            {overdueCount.toLocaleString('en-US')}
          </span>
          <span
            className={`text-[11px] block ${
              overdueCount > 0 ? 'text-amber-700 font-medium' : 'text-slate-500'
            }`}
          >
            {overdueCount > 0
              ? `تجاوزت ${updateIntervalDays} يوم`
              : `ملتزمة بمهلة ${updateIntervalDays} يوم`}
          </span>
        </div>

        <div className="bg-white p-3.5 sm:p-5 space-y-1">
          <span className="text-xs font-medium text-slate-500 block">نسبة الالتزام بالمتابعة</span>
          <span className="text-xl sm:text-2xl font-bold tabular-nums text-slate-900 block">
            {commitmentRate}%
          </span>
          <span className="text-[11px] text-slate-500 tabular-nums block">
            {activeAssignedCasesCount > 0
              ? `${onTimeCasesCount} من ${activeAssignedCasesCount} ${
                  activeAssignedCasesCount >= 3 && activeAssignedCasesCount <= 10
                    ? 'حالات محدّثة'
                    : 'حالة محدّثة'
                }`
              : 'بناءً على سجل الأداء السابق'}
          </span>
        </div>
      </div>
    </section>
  );
}
