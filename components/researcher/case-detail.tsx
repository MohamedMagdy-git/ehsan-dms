'use client';

import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronRight, Clock, FileText, HeartPulse, Users, Wallet } from 'lucide-react';
import { formatCaseCode } from '@/lib/case-code';
import { getCaseStatusMeta } from '@/lib/case-status';
import { Case, CaseStatus, ChecklistItem, PriorityLevel } from '@/types/field-case';
import { CasePriorityBadge } from './case-priority-badge';

export interface CaseDetailProps {
  caseData: Case;
  checklistItems?: ChecklistItem[];
  onBack: () => void;
  onAction: () => void;
  onOpenChecklist?: () => void;
  hideHeader?: boolean;
}

type DetailTab = 'overview' | 'members' | 'health' | 'finance' | 'docs';

const TABS: ReadonlyArray<{ id: DetailTab; label: string }> = [
  { id: 'overview', label: 'نظرة عامة' },
  { id: 'members', label: 'الأفراد' },
  { id: 'health', label: 'الصحة' },
  { id: 'finance', label: 'المالية' },
  { id: 'docs', label: 'المستندات' },
];

const TAB_OFFSET: Record<DetailTab, string> = {
  overview: 'translate-x-0',
  members: '-translate-x-full',
  health: '-translate-x-[200%]',
  finance: '-translate-x-[300%]',
  docs: '-translate-x-[400%]',
};

const formatEgp = (val?: number): string => `${(val ?? 0).toLocaleString('en-US')} ج.م`;

export function CaseDetail({
  caseData, checklistItems = [], onBack, onAction, onOpenChecklist, hideHeader = false,
}: CaseDetailProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const { form, status, completionScore, financialGap, returnNote } = caseData;
  const { head, children, otherMembers, housing, assessment } = form;
  const priority: PriorityLevel = assessment.priority;
  const score = Math.max(0, Math.min(100, Math.round(completionScore)));
  const statusMeta = getCaseStatusMeta(status);

  const illMembers = [
    ...(head.illness.hasIllness ? [{ name: head.fullName, role: 'عائل الأسرة', ill: head.illness }] : []),
    ...children.filter((c) => c.illness.hasIllness).map((c) => ({ name: c.name, role: 'ابن/ابنة', ill: c.illness })),
    ...otherMembers.filter((m) => m.illness.hasIllness).map((m) => ({ name: m.name, role: m.relation, ill: m.illness })),
  ];

  const docEntries: Array<{ label: string; present: boolean }> = [
    { label: 'بطاقة العائل (أمام)', present: Boolean(head.documents.nationalIdFront) },
    { label: 'بطاقة العائل (خلف)', present: Boolean(head.documents.nationalIdBack) },
    { label: 'شهادة الميلاد / القيد', present: Boolean(head.documents.birthCertificate) },
    ...(head.documents.civilDocument ? [{ label: 'المستند الاجتماعي', present: true }] : []),
    ...children.map((c) => ({ label: `إثبات شخصية (${c.name})`, present: Boolean(c.documents?.nationalIdOrCert) })),
    ...otherMembers.map((m) => ({ label: `إثبات شخصية (${m.name})`, present: Boolean(m.documents?.nationalIdOrCert) })),
    ...checklistItems.map((ci) => ({ label: ci.label, present: ci.met })),
  ];

  const financeCells = [
    { label: 'الدخل الثابت', value: formatEgp(housing.monthlyIncome) },
    { label: 'الدخل الإضافي', value: formatEgp(housing.extraIncome) },
    { label: `الإيجار (${housing.housingType})`, value: formatEgp(housing.monthlyRent) },
    { label: 'الالتزامات والديون', value: formatEgp(housing.monthlyDebts) },
  ];

  const actionLabel =
    status === CaseStatus.NeedsCompletion ? 'استكمال البيانات المطلوبة'
      : status === CaseStatus.UpdateRequired ? 'تحديث بيانات الحالة'
        : status === CaseStatus.Draft ? 'متابعة المسودة'
          : 'تعديل بيانات الحالة';

  const showBanners = (Boolean(returnNote) && status === CaseStatus.NeedsCompletion) || status === CaseStatus.UpdateRequired;

  return (
    <div dir="rtl" className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between">
      <div>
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
            <h1 className="text-center font-mono text-sm font-bold text-slate-800 tracking-tight truncate">
              {formatCaseCode(caseData.caseNo)}
            </h1>
            <span aria-hidden="true" className="w-9" />
          </header>
        )}

        {/* Crisp White Case Identity Summary Card */}
        <section aria-label="ملخص الحالة" className="bg-white border-b border-slate-200/80 px-4 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-bold text-slate-900 leading-snug truncate">{head.fullName}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 tabular-nums">
                <span>{caseData.area}</span>
                <span aria-hidden="true">·</span>
                <span>{caseData.totalMembers} أفراد</span>
                <span aria-hidden="true">·</span>
                <span dir="ltr">{head.phone}</span>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
                <span className={statusMeta.badgeClassName}>{statusMeta.label}</span>
                <CasePriorityBadge level={priority} />
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenChecklist}
              disabled={!onOpenChecklist}
              aria-label={`اكتمال الملف ${score}%`}
              className={`relative w-12 h-12 shrink-0 flex items-center justify-center rounded-full ${onOpenChecklist ? 'cursor-pointer hover:bg-slate-50 transition-transform duration-150 ease-out active:scale-95 select-none' : 'cursor-default'}`}
            >
              <svg viewBox="0 0 36 36" className="w-12 h-12 -rotate-90" aria-hidden="true">
                <circle cx="18" cy="18" r="15" fill="none" stroke="#e2e8f0" strokeWidth="3" />
                <circle cx="18" cy="18" r="15" fill="none" stroke="#005756" strokeWidth="3" strokeDasharray="94.2" strokeDashoffset={94.2 - (94.2 * score) / 100} strokeLinecap="round" />
              </svg>
              <span className="absolute tabular-nums text-[11px] font-bold text-slate-900">{score}%</span>
            </button>
          </div>
        </section>

        {showBanners && (
          <div className="px-4 pt-3 space-y-2">
            {status === CaseStatus.NeedsCompletion && returnNote && (
              <div role="alert" className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-3 flex items-start gap-2.5 text-slate-800">
                <AlertCircle size={16} className="shrink-0 mt-0.5 text-slate-500" aria-hidden="true" />
                <div className="text-xs leading-relaxed"><span className="font-bold text-slate-900 block">ملاحظات المراجعة المطلوبة:</span><span className="text-slate-600">{returnNote}</span></div>
              </div>
            )}
            {status === CaseStatus.UpdateRequired && (
              <div role="status" className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-3 flex items-start gap-2.5 text-slate-800">
                <Clock size={16} className="shrink-0 mt-0.5 text-slate-500" aria-hidden="true" />
                <p className="text-xs text-slate-600 leading-relaxed">مرّ 180 يوماً على آخر زيارة؛ يلزم تحديث بيانات الأسرة.</p>
              </div>
            )}
          </div>
        )}

        <nav aria-label="أقسام ملف الحالة" className={`sticky ${hideHeader ? 'top-0' : 'top-12'} z-20 bg-white/85 backdrop-blur-md border-b border-slate-200/80 mt-3 px-2`}>
          <div className="relative grid grid-cols-5">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute bottom-0 right-0 w-1/5 h-0.5 rounded-full bg-slate-900 transition-all duration-200 ease-out motion-reduce:transition-none ${TAB_OFFSET[activeTab]}`}
            />
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative z-10 min-h-[44px] px-1 text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all duration-150 ease-out active:scale-95 select-none cursor-pointer ${activeTab === tab.id ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </nav>

        {/* Tab Panels */}
        <main className="px-4 py-4 pb-24">
          <div key={activeTab} className="space-y-3 animate-in fade-in duration-150 ease-out motion-reduce:animate-none">
          {activeTab === 'overview' && (
            <>
              <div className="rounded-xl bg-white border border-slate-200/80 p-4 space-y-1.5">
                <h3 className="text-xs font-semibold text-slate-500">ملخص الباحث الميداني</h3>
                <p className="text-sm text-slate-800 leading-relaxed">{assessment.summary || 'لم يُضف ملخص ميداني بعد.'}</p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-white border border-slate-200/80 p-3.5">
                  <span className="text-[11px] text-slate-500 block">الفجوة المالية الشهرية</span>
                  <p className="tabular-nums text-base font-bold text-slate-900 mt-1">{formatEgp(financialGap)}</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200/80 p-3.5">
                  <span className="text-[11px] text-slate-500 block">آخر تحديث</span>
                  <p className="tabular-nums text-sm font-bold text-slate-900 mt-1 flex items-center gap-1.5">
                    <Clock size={14} className="text-slate-400 shrink-0" aria-hidden="true" />
                    <span>{caseData.lastUpdatedAt}</span>
                  </p>
                </div>
              </div>
              <div className="rounded-xl bg-white border border-slate-200/80 p-4 space-y-2.5 text-xs text-slate-600 divide-y divide-slate-100">
                <div className="flex justify-between gap-2"><span>العنوان</span><span className="font-semibold text-slate-900 text-left">{housing.address}</span></div>
                <div className="flex justify-between gap-2 pt-2.5"><span>المساعدة المطلوبة</span><span className="font-semibold text-slate-900 text-left">{assessment.aidType}{assessment.aidFrequency ? ` (${assessment.aidFrequency})` : ''}</span></div>
                {caseData.referralSource && <div className="flex justify-between gap-2 pt-2.5"><span>مصدر الترشيح</span><span className="font-semibold text-slate-900 text-left">{caseData.referralSource}</span></div>}
              </div>
            </>
          )}

          {activeTab === 'members' && (
            <div className="space-y-2.5">
              <div className="rounded-xl bg-white border border-slate-200/80 p-3.5 flex items-center justify-between gap-3">
                <div><span className="text-[11px] font-semibold text-slate-500">عائل الأسرة</span><h3 className="text-sm font-bold text-slate-900 mt-0.5">{head.fullName}</h3><p className="text-xs text-slate-500 mt-0.5">{head.maritalStatus} · {head.workCapacity}</p></div>
                <Users size={17} className="text-slate-400 shrink-0" aria-hidden="true" />
              </div>
              {children.map((c) => (
                <div key={c.id} className="rounded-xl bg-white border border-slate-200/80 p-3.5">
                  <h3 className="text-sm font-bold text-slate-900">{c.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">ابن/ابنة{c.age !== undefined ? ` · ${c.age} سنة` : ''} · {c.educationStatus} · {c.workStatus}</p>
                </div>
              ))}
              {otherMembers.map((m) => (
                <div key={m.id} className="rounded-xl bg-white border border-slate-200/80 p-3.5">
                  <h3 className="text-sm font-bold text-slate-900">{m.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{m.relation}{m.age !== undefined ? ` · ${m.age} سنة` : ''} · {m.workCapacity}</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'health' && (
            <div className="space-y-2.5">
              {illMembers.length > 0 ? illMembers.map((item, idx) => (
                <div key={`${item.name}-${idx}`} className="rounded-xl bg-white border border-slate-200/80 p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0"><HeartPulse size={15} className="text-slate-400 shrink-0" aria-hidden="true" /><span className="text-sm font-bold text-slate-900 truncate">{item.name}</span><span className="text-[11px] text-slate-500 shrink-0">({item.role})</span></div>
                    <span className="tabular-nums text-xs font-bold text-slate-900 shrink-0">{formatEgp(item.ill.monthlyTreatmentCost)}</span>
                  </div>
                  <p className="text-xs text-slate-600">{item.ill.diseaseTypes?.join('، ') || 'حالة مرضية'}{item.ill.coverage ? ` · التغطية: ${item.ill.coverage}` : ''}</p>
                  {item.ill.description && <p className="text-xs text-slate-500">{item.ill.description}</p>}
                </div>
              )) : (
                <div className="rounded-xl bg-white border border-slate-200/80 p-6 text-center text-xs text-slate-500 flex flex-col items-center gap-2"><CheckCircle2 size={20} className="text-slate-400" aria-hidden="true" /><span>لا توجد أمراض مزمنة مسجلة لهذه الأسرة.</span></div>
              )}
            </div>
          )}

          {activeTab === 'finance' && (
            <div className="rounded-xl bg-white border border-slate-200/80 p-4 space-y-3 text-xs">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm"><Wallet size={15} className="text-slate-400" aria-hidden="true" /><span>البيان المالي والأصول</span></div>
              <div className="grid grid-cols-2 gap-2.5">
                {financeCells.map((cell) => (
                  <div key={cell.label} className="p-3 rounded-xl bg-slate-50 border border-slate-100"><span className="text-slate-500 block">{cell.label}</span><span className="tabular-nums font-bold text-slate-900 text-sm mt-0.5 block">{cell.value}</span></div>
                ))}
              </div>
              <div className="pt-2.5 border-t border-slate-100"><span className="text-slate-500 block mb-1">الممتلكات والأصول:</span><span className="font-semibold text-slate-900">{housing.assets.join('، ') || 'لا يوجد'}</span></div>
            </div>
          )}

          {activeTab === 'docs' && (
            <div className="space-y-2">
              {docEntries.map((doc, idx) => (
                <div key={`${doc.label}-${idx}`} className="rounded-xl bg-white border border-slate-200/80 px-3.5 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0"><FileText size={15} className="text-slate-400 shrink-0" aria-hidden="true" /><span className="text-xs font-semibold text-slate-800 truncate">{doc.label}</span></div>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border text-[11px] font-semibold shrink-0 whitespace-nowrap ${doc.present ? 'bg-[#F0F7F7]/85 backdrop-blur-xs text-[#005756] border-[#CCE0E0]' : 'bg-slate-100/70 backdrop-blur-xs text-slate-700 border-slate-200/60'}`}>
                    {doc.present ? <CheckCircle2 size={12} aria-hidden="true" /> : <AlertCircle size={12} aria-hidden="true" />}
                    <span>{doc.present ? 'مرفق' : 'ناقص'}</span>
                  </span>
                </div>
              ))}
            </div>
          )}
          </div>
        </main>
      </div>

      {/* Sticky Bottom Primary Action Bar (Strict #005756 CTA) */}
      <footer className="sticky bottom-0 z-20 bg-white/85 backdrop-blur-md border-t border-slate-200/80 px-4 py-3">
        <button type="button" onClick={onAction} className="w-full min-h-[48px] px-5 rounded-xl bg-[#005756] hover:bg-[#004746] text-white text-sm font-bold transition-transform duration-150 ease-out active:scale-[0.97] select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/30">
          {actionLabel}
        </button>
      </footer>
    </div>
  );
}
