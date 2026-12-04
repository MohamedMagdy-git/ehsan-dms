'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  FileCheck,
  FileText,
  Download,
  MapPin,
  Edit3,
  Plus,
} from 'lucide-react';
import type { BeneficiaryCase, MemberProfile } from '@/types';
import {
  getCoreDocumentsStats,
  isReportWithinSixMonths,
  type SurveyCompletenessResult,
} from '@/lib/survey-completeness';

interface TabCompletenessDocsProps {
  currentCase: BeneficiaryCase;
  checklist: SurveyCompletenessResult;
  members: MemberProfile[];
  canManageCases: boolean;
  onOpenSurvey: () => void;
  onEditCase: () => void;
  onOpenAddAttachment: () => void;
}

export function TabCompletenessDocs({
  currentCase,
  checklist,
  members,
  canManageCases,
  onOpenSurvey,
  onEditCase,
  onOpenAddAttachment,
}: TabCompletenessDocsProps) {
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);
  const coreDocs = getCoreDocumentsStats(currentCase);
  const headMember = members.find((m) => m.role === 'head') || members[0];
  const headMarital = String(headMember?.maritalStatus || '');
  const isWidowedCase =
    headMarital.includes('أرمل') ||
    Boolean(currentCase.assistanceReasons?.includes('أيتام')) ||
    Boolean(currentCase.vulnerability?.isOrphanHousehold);
  const isDivorcedCase = headMarital.includes('مطلق');
  const sickMembers = members.filter((m) => Boolean(m.medical?.hasDisease));

  return (
    <div className="space-y-4">
      {/* 1. بطاقة نسبة اكتمال الاستمارة الموحدة */}
      <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-800 text-sm">
              موقف اكتمال الاستمارة الموحدة
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              مستوفى {checklist.completedFields} من أصل {checklist.totalFields} بنداً ·{' '}
              {checklist.isComplete
                ? 'جاهزة للمراجعة والاعتماد'
                : `${checklist.missingCount} نواقص مطلوبة`}
            </p>
          </div>
          <span className="text-lg font-extrabold text-[var(--brand-primary)] tabular-nums">
            {checklist.completenessPercentage}%
          </span>
        </div>

        <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
          <div
            style={{ width: `${checklist.completenessPercentage}%` }}
            className="h-full bg-[var(--brand-primary)] rounded-full transition-all duration-300"
          />
        </div>
      </div>

      {/* 2. قائمة النواقص الفعلية القابلة للإجراء أو رسالة الجاهزية 100% */}
      {checklist.isComplete ? (
        <div className="p-4 bg-[var(--brand-tint)] border border-[var(--brand-tint-border)] rounded-xl flex items-start gap-3">
          <CheckCircle2 size={20} className="text-[var(--brand-primary)] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <h4 className="text-sm font-bold text-slate-900">
              الملف مكتمل 100% وجاهز للاعتماد
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              جميع البيانات الأساسية وبيانات الأسرة والسكن والتقييم الميداني مستوفاة بالكامل.
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle size={15} className="text-amber-700 shrink-0" />
              <h4 className="font-bold text-slate-800 text-xs sm:text-sm tabular-nums">
                النواقص الفعلية المطلوب استكمالها ({checklist.missingItems.length})
              </h4>
            </div>

            {canManageCases && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenSurvey}
                  className="px-2.5 py-1.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <MapPin size={12} />
                  <span>استكمال عبر البحث الميداني</span>
                </button>
                <button
                  type="button"
                  onClick={onEditCase}
                  className="px-2.5 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 size={12} className="text-slate-400" />
                  <span>تعديل البيانات</span>
                </button>
              </div>
            )}
          </div>

          <ul className="divide-y divide-slate-100 text-xs">
            {checklist.missingItems.map((missingText, idx) => (
              <li key={idx} className="px-4 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-5 h-5 rounded-full bg-amber-50 border border-amber-200/80 text-amber-800 text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="font-medium text-slate-800">{missingText}</span>
                </div>
                <span className="text-[11px] font-semibold text-amber-700 shrink-0">ناقص</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 3. المستندات الأساسية وفحوصات الهوية والحالة المدنية والطبية */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <h4 className="font-bold text-slate-800 text-xs sm:text-sm flex items-center gap-1.5">
            <FileCheck size={15} className="text-slate-400" />
            <span>المستندات الأساسية ووثائق الأسرة</span>
          </h4>
          <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
            {coreDocs.completed} من {coreDocs.total} فئات مكتملة
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
          {coreDocs.checks.map((chk, idx) => (
            <div
              key={idx}
              className="px-3 py-2.5 rounded-lg border border-slate-200/80 bg-slate-50/70 flex items-center justify-between gap-2"
            >
              <span className="font-semibold text-slate-700 truncate">{chk.label}</span>
              <span
                className={`text-[11px] font-bold shrink-0 ${
                  chk.done ? 'text-[var(--brand-primary)]' : 'text-amber-700'
                }`}
              >
                {chk.statusLabel || (chk.done ? 'مكتمل' : 'ناقص')}
              </span>
            </div>
          ))}
        </div>

        {(isWidowedCase || isDivorcedCase) && (
          <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs flex items-center justify-between gap-2">
            <span className="text-slate-600 font-medium">
              {isWidowedCase ? 'مستند شهادة الوفاة' : 'مستند قسيمة الطلاق'}
            </span>
            <span
              className={`font-semibold ${
                (isWidowedCase
                  ? currentCase.civilDocs?.deathCertificate
                  : currentCase.civilDocs?.divorceCertificate)
                  ? 'text-[var(--brand-primary)]'
                  : 'text-amber-700'
              }`}
            >
              {isWidowedCase
                ? currentCase.civilDocs?.deathCertificate || 'غير مرفق'
                : currentCase.civilDocs?.divorceCertificate || 'غير مرفق'}
            </span>
          </div>
        )}

        {sickMembers.length > 0 && (
          <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
            <span className="text-[11px] font-bold text-slate-600 block">
              المستندات الطبية للحالات المرضية ({sickMembers.length})
            </span>
            {sickMembers.map((m) => {
              const isRecent = isReportWithinSixMonths(m.medical?.reportDate);
              const hasAnyDoc = Boolean(
                m.medical?.medicalDocs?.medicalReport ||
                  m.medical?.medicalDocs?.prescription ||
                  m.medical?.medicalDocs?.labsAndScans
              );
              return (
                <div
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-1 text-[11px] text-slate-600"
                >
                  <span className="font-semibold text-slate-800">{m.fullName}</span>
                  <span className="tabular-nums">
                    التقرير: {m.medical?.reportDate || 'غير مسجل'} ({isRecent ? 'حديث' : 'قديم'}) ·{' '}
                    {hasAnyDoc ? 'مرفق طبي متاح' : 'بدون مرفق طبي'}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. أرشيف المرفقات */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h4 className="font-bold text-slate-800 text-xs sm:text-sm tabular-nums">
              المرفقات والأوراق المسجلة ({coreDocs.nonVoiceAttachments.length})
            </h4>
            <p className="text-[11px] text-slate-500">
              صور البطاقات، شهادات الميلاد، التقارير الطبية، وعقود السكن
            </p>
          </div>
          {canManageCases && (
            <button
              type="button"
              onClick={onOpenAddAttachment}
              className="px-3 py-1.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
            >
              <Plus size={13} />
              <span>إضافة مستند</span>
            </button>
          )}
        </div>

        {coreDocs.nonVoiceAttachments.length === 0 ? (
          <div className="py-6 text-center text-slate-400 border border-dashed border-slate-200 rounded-xl text-xs">
            لا توجد مرفقات ورقية مضافة حتى الآن
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {coreDocs.nonVoiceAttachments.map((att) => (
              <div
                key={att.id}
                className="p-3 bg-slate-50/70 border border-slate-200 rounded-xl flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <FileText size={15} className="text-slate-400 shrink-0" />
                    <span className="font-bold text-slate-800 truncate">{att.title}</span>
                  </div>
                  <div className="text-[11px] tabular-nums text-slate-400 mt-0.5 truncate">
                    {att.fileName} {att.fileSize ? `· ${att.fileSize}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDownloadNotice(att.title);
                    setTimeout(() => setDownloadNotice(null), 3000);
                  }}
                  className="p-2 text-slate-600 hover:text-[var(--brand-primary)] hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition-colors cursor-pointer shrink-0"
                  title="معاينة أو تنزيل"
                >
                  <Download size={14} />
                </button>
              </div>
            ))}
          </div>
        )}

        {downloadNotice && (
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-[var(--brand-primary)] font-semibold">
            تم تجهيز المستند: {downloadNotice}
          </div>
        )}
      </div>
    </div>
  );
}
