'use client';

import React, { useState, useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useApp } from '@/context/app-context';
import {
  Search,
  Eye,
  ShieldCheck,
  FileText,
  MapPin,
  RotateCcw,
  ArrowLeft,
} from 'lucide-react';
import { BeneficiaryCase } from '@/types';
import { CaseReviewApprovalModal } from '@/components/cases/case-review-approval-modal';
import { CustomSelect } from '@/components/ui/custom-select';
import {
  CASE_STATUS_META,
  CANONICAL_CASE_STATUS_OPTIONS,
  normalizeCaseStatus,
} from '@/lib/case-status';
import {
  getDataUpdateIntervalDays,
  getEffectiveCasePriorityInfo,
  UNIFIED_PRIORITY_FILTER_OPTIONS,
  matchesPriorityFilter,
} from '@/services/scoring-engine';
import { calculateFieldSurveyCompleteness } from '@/lib/survey-completeness';

export function CasesView({ onOpenNewCase: _onOpenNewCase }: { onOpenNewCase?: () => void }) {
  const {
    cases,
    setSelectedCaseId,
    setEditingCase,
    permissions,
    scoringConfig,
    openFieldSurvey,
    setActiveSection,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [researcherFilter, setResearcherFilter] = useState<string>('all');
  const [reviewApprovalModalCase, setReviewApprovalModalCase] = useState<BeneficiaryCase | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const sectionTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.22, ease: 'easeOut' as const };

  const updateIntervalDays = getDataUpdateIntervalDays(scoringConfig);

  const { pendingReviewCount, pendingOnlyCount, revisionCount } = useMemo(() => {
    let pendingOnly = 0;
    let revision = 0;
    for (const c of cases) {
      const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
      if (canonical === 'pending_review') pendingOnly += 1;
      else if (canonical === 'needs_revision') revision += 1;
    }
    return {
      pendingReviewCount: pendingOnly + revision,
      pendingOnlyCount: pendingOnly,
      revisionCount: revision,
    };
  }, [cases]);

  // Distinct researchers list
  const researchers = useMemo(() => {
    return Array.from(new Set(cases.map((c) => c.assignedResearcher))).filter(Boolean);
  }, [cases]);

  // Filtered cases
  const filteredCases = useMemo(() => {
    return cases.filter((c) => {
      const canonicalStatus = normalizeCaseStatus(c.status, c.isVisitOverdue);
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        q === '' ||
        (c.primaryName && c.primaryName.toLowerCase().includes(q)) ||
        (c.secondaryName && c.secondaryName.toLowerCase().includes(q)) ||
        c.fullName.toLowerCase().includes(q) ||
        c.nationalId.includes(searchQuery.trim()) ||
        c.code.toLowerCase().includes(q) ||
        c.district.toLowerCase().includes(q);

      const matchesStatus = statusFilter === 'all' || canonicalStatus === statusFilter;
      const matchesPriority = matchesPriorityFilter(c, priorityFilter);
      const matchesOverdue =
        !overdueOnly || canonicalStatus === 'needs_update' || Boolean(c.isVisitOverdue);
      const matchesResearcher = researcherFilter === 'all' || c.assignedResearcher === researcherFilter;

      return matchesSearch && matchesStatus && matchesPriority && matchesOverdue && matchesResearcher;
    });
  }, [cases, searchQuery, statusFilter, priorityFilter, overdueOnly, researcherFilter]);

  const hasActiveFilters =
    Boolean(searchQuery) ||
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    overdueOnly ||
    researcherFilter !== 'all';

  return (
    <>
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={sectionTransition}
        className="space-y-5"
      >
        {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">سجل الحالات</h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            بيانات الأسر المسجلة وملفاتها الميدانية · إجمالي {cases.length} أسرة
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openFieldSurvey()}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200/80 hover:bg-slate-50 hover:text-[var(--brand-primary)] text-slate-700 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MapPin size={15} className="text-slate-400" />
            <span>بحث ميداني</span>
          </button>
        </div>
      </div>

      {/* Pending Review Alert Banner */}
      {pendingReviewCount > 0 && (
        <div className="bg-[var(--brand-primary)]/[0.03] border border-[var(--brand-tint-border)] rounded-2xl p-4 shadow-none flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-[var(--brand-tint)] text-[var(--brand-primary)] flex items-center justify-center shrink-0">
              <ShieldCheck size={15} className="shrink-0" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center flex-wrap gap-2">
                <span className="text-sm font-bold text-slate-800">
                  حالات بانتظار الاعتماد
                </span>
                <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-semibold text-[#005756] bg-[#005756]/[0.08] backdrop-blur-sm border border-[#005756]/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.8)] select-none tabular-nums">
                  {pendingReviewCount === 1
                    ? 'حالة واحدة'
                    : pendingReviewCount === 2
                    ? 'حالتان'
                    : pendingReviewCount <= 10
                    ? `${pendingReviewCount} حالات`
                    : `${pendingReviewCount} حالة`}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1 tabular-nums">
                توجد حالات جديدة بانتظار مراجعتك لاعتمادها.
                {revisionCount > 0 && (
                  <span className="text-slate-500">
                    {' '}({pendingOnlyCount} قيد المراجعة · {revisionCount} استكمال البيانات)
                  </span>
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('cases-review')}
            className="bg-white border border-slate-200 text-[var(--brand-primary)] hover:bg-teal-50 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>مراجعة الآن</span>
            <ArrowLeft size={14} />
          </button>
        </div>
      )}

      {/* Filter and Search Controls */}
      <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-none space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {/* Search box */}
          <div className="relative md:col-span-2">
            <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="ابحث بالاسم، الرقم القومي، الكود، أو المنطقة..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pr-9 pl-4 py-2 text-xs sm:text-sm font-medium text-slate-800 placeholder:text-slate-400 border border-slate-200/80 rounded-xl bg-slate-50/60 focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)] transition-colors"
            />
          </div>

          {/* Status filter */}
          <CustomSelect
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'all', label: 'كل الحالات' },
              ...CANONICAL_CASE_STATUS_OPTIONS.map((opt) => ({
                value: opt.value,
                label: opt.label,
              })),
            ]}
            ariaLabel="تصفية حسب حالة الملف"
            triggerClassName="h-10 bg-slate-50/60 border-slate-200/80 font-medium"
          />

          {/* Priority filter */}
          <CustomSelect
            value={priorityFilter}
            onChange={setPriorityFilter}
            options={UNIFIED_PRIORITY_FILTER_OPTIONS}
            ariaLabel="تصفية حسب الأولوية"
            triggerClassName="h-10 bg-slate-50/60 border-slate-200/80 font-medium"
          />
        </div>

        {/* Secondary filters row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            {/* Researcher Filter */}
            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-medium">الباحث المسؤول:</span>
              <CustomSelect
                size="sm"
                value={researcherFilter}
                onChange={setResearcherFilter}
                options={[
                  { value: 'all', label: 'كل الباحثين' },
                  ...researchers.map((r) => ({ value: r, label: r })),
                ]}
                ariaLabel="تصفية حسب الباحث"
                className="w-auto min-w-[140px]"
                triggerClassName="h-8 py-1 px-2.5 bg-slate-50/60 border-slate-200/80 rounded-lg text-xs font-medium"
                menuMinWidth={170}
              />
            </div>

            {/* Overdue Checkbox */}
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={overdueOnly}
                onChange={(e) => setOverdueOnly(e.target.checked)}
                className="w-3.5 h-3.5 rounded-sm border-slate-300 accent-[var(--brand-primary)] focus:ring-[var(--brand-primary)] cursor-pointer"
              />
              <span className={overdueOnly ? 'font-semibold text-amber-700' : 'font-medium text-slate-600'}>
                تحديث البيانات فقط (تجاوزت {updateIntervalDays} يوم)
              </span>
            </label>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setPriorityFilter('all');
                setOverdueOnly(false);
                setResearcherFilter('all');
              }}
              className="text-xs font-medium text-slate-500 hover:text-[var(--brand-primary)] transition-colors cursor-pointer"
            >
              إعادة ضبط الفلاتر
            </button>
          )}
        </div>
      </div>

      {/* Cases View: Responsive Cards on Mobile + Table on Desktop */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-none overflow-hidden">
        {/* Mobile View: Responsive Card List (360px - 430px) */}
        <div className="block md:hidden divide-y divide-slate-100">
          {filteredCases.length === 0 ? (
            <div className="py-12 text-center text-slate-500 px-4">
              <p className="font-semibold text-sm text-slate-700">لا توجد حالات مطابقة للبحث</p>
              <p className="text-xs mt-1 text-slate-400">جرّب تغيير كلمات البحث أو إعادة ضبط الفلاتر</p>
            </div>
          ) : (
            filteredCases.map((c) => {
              const priorityInfo = getEffectiveCasePriorityInfo(c);
              const completeness = calculateFieldSurveyCompleteness(c);
              const canonicalStatus = normalizeCaseStatus(c.status, c.isVisitOverdue);
              const statusMeta = CASE_STATUS_META[canonicalStatus];
              const isDeletedCase = canonicalStatus === 'deleted';

              return (
                <div
                  key={c.id}
                  className={`p-4 space-y-2.5 hover:bg-slate-50/70 transition-colors cursor-pointer ${
                    isDeletedCase ? 'opacity-75' : ''
                  }`}
                  onClick={() => setSelectedCaseId(c.id)}
                >
                  {/* Header Row: Name & Priority */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-slate-900 text-sm">
                          {c.primaryName || c.fullName}
                        </span>
                        {c.secondaryName && (
                          <span className="text-xs text-slate-500 font-normal">({c.secondaryName})</span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center flex-wrap gap-1.5">
                        <span className="tabular-nums text-slate-500">{c.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{c.district}</span>
                        {c.vulnerability.isOrphanHousehold && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>أيتام ({c.vulnerability.orphanCount})</span>
                          </>
                        )}
                        {c.vulnerability.hasChronicIllness && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>مرض مزمن</span>
                          </>
                        )}
                      </div>
                    </div>
                    <span className={`text-[11px] shrink-0 tabular-nums ${priorityInfo.tableTextClassName}`}>
                      {priorityInfo.badgeText}
                    </span>
                  </div>

                  {/* Status & Financial Gap row */}
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <span className={statusMeta.badgeClassName}>{statusMeta.label}</span>
                      <span className="text-xs text-slate-500 tabular-nums">
                        {completeness.completenessPercentage}%
                      </span>
                    </div>
                    <div className="text-left tabular-nums">
                      <span className="text-[11px] text-slate-400 font-sans ml-1">عجز:</span>
                      <span className="font-semibold text-slate-800">
                        {c.financials.netFinancialGap.toLocaleString('en-US')}
                      </span>
                      <span className="text-[11px] text-slate-500 font-sans mr-0.5"> ج.م</span>
                    </div>
                  </div>

                  {/* Researcher & Visit Warning */}
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="truncate">الباحث: {c.assignedResearcher}</span>
                    {canonicalStatus === 'draft' ? (
                      <span className="text-slate-500 font-medium shrink-0">
                        بانتظار استكمال البحث
                      </span>
                    ) : canonicalStatus === 'needs_update' ? (
                      <span className="text-amber-700 font-medium shrink-0">
                        تحتاج تحديث دوري للبيانات
                      </span>
                    ) : null}
                  </div>

                  {/* Action Buttons with 44px min touch target */}
                  <div className="flex items-center gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => setSelectedCaseId(c.id)}
                      className="flex-1 min-h-[44px] py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Eye size={15} className="text-slate-500" />
                      <span>التفاصيل</span>
                    </button>
                    {isDeletedCase ? null : canonicalStatus === 'pending_review' ? (
                      <button
                        type="button"
                        onClick={() => setReviewApprovalModalCase(c)}
                        className="flex-1 min-h-[44px] py-2 px-3 rounded-xl bg-white border border-slate-200/80 hover:bg-slate-50 hover:text-[var(--brand-primary)] text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <ShieldCheck size={15} className="text-slate-400" />
                        <span>فحص واعتماد</span>
                      </button>
                    ) : canonicalStatus === 'needs_revision' ? (
                      <button
                        type="button"
                        onClick={() => setReviewApprovalModalCase(c)}
                        className="flex-1 min-h-[44px] py-2 px-3 rounded-xl bg-white border border-slate-200/80 hover:bg-slate-50 hover:text-[var(--brand-primary)] text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <RotateCcw size={15} className="text-slate-400" />
                        <span>متابعة التعديل</span>
                      </button>
                    ) : permissions.canManageCases ? (
                      <button
                        type="button"
                        onClick={() => openFieldSurvey(c.id)}
                        className="flex-1 min-h-[44px] py-2 px-3 rounded-xl bg-white border border-slate-200/80 hover:bg-slate-50 hover:text-[var(--brand-primary)] text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <MapPin size={14} className="text-slate-400" />
                        <span>{canonicalStatus === 'draft' ? 'بدء بحث' : 'بحث ميداني'}</span>
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop View: Full Data Table (md and up) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-slate-600 text-xs font-semibold">
                <th className="py-3.5 px-4 tracking-tight">الأسرة والكود</th>
                <th className="py-3.5 px-3 tracking-tight">الرقم القومي والموبايل</th>
                <th className="py-3.5 px-3 tracking-tight">المنطقة والمحافظة</th>
                <th className="py-3.5 px-3 tracking-tight">العجز الشهري</th>
                <th className="py-3.5 px-3 tracking-tight">حالة الملف</th>
                <th className="py-3.5 px-3 tracking-tight">الأولوية</th>
                <th className="py-3.5 px-3 tracking-tight">الباحث وآخر نزول</th>
                <th className="py-3.5 px-4 text-center tracking-tight">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredCases.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <p className="font-semibold text-sm text-slate-700">لا توجد حالات مطابقة للبحث</p>
                    <p className="text-xs mt-1 text-slate-400">جرّب تغيير كلمات البحث أو إعادة ضبط الفلاتر</p>
                  </td>
                </tr>
              ) : (
                filteredCases.map((c) => {
                  const priorityInfo = getEffectiveCasePriorityInfo(c);
                  const completeness = calculateFieldSurveyCompleteness(c);
                  const canonicalStatus = normalizeCaseStatus(c.status, c.isVisitOverdue);
                  const statusMeta = CASE_STATUS_META[canonicalStatus];
                  const isDeletedCase = canonicalStatus === 'deleted';

                  return (
                    <tr
                      key={c.id}
                      className={`hover:bg-slate-50/70 transition-colors cursor-pointer group ${
                        isDeletedCase ? 'opacity-75' : ''
                      }`}
                      onClick={() => setSelectedCaseId(c.id)}
                    >
                      {/* Code & Name */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 group-hover:text-[var(--brand-primary)] transition-colors flex items-center gap-1.5 flex-wrap">
                          <span>{c.primaryName || c.fullName}</span>
                          {c.secondaryName && (
                            <span className="text-slate-500 font-normal text-xs">
                              ({c.secondaryName})
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 flex items-center flex-wrap gap-1.5">
                          <span className="tabular-nums">{c.code}</span>
                          {c.vulnerability.isOrphanHousehold && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>أيتام ({c.vulnerability.orphanCount})</span>
                            </>
                          )}
                          {c.vulnerability.hasChronicIllness && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>مرض مزمن</span>
                            </>
                          )}
                        </div>
                      </td>

                      {/* National ID & Phone */}
                      <td className="py-3.5 px-3 tabular-nums">
                        <div className="text-slate-700 font-medium">
                          {permissions.canViewBeneficiaryPII
                            ? c.nationalId
                            : `${c.nationalId.substring(0, 5)}*********`}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {permissions.canViewBeneficiaryPII ? c.phone : '010********'}
                        </div>
                      </td>

                      {/* District */}
                      <td className="py-3.5 px-3">
                        <div className="font-medium text-slate-700">{c.district}</div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[140px]">
                          {c.governorate}
                        </div>
                      </td>

                      {/* Financial Gap */}
                      <td className="py-3.5 px-3 tabular-nums">
                        <div className="font-semibold text-slate-800">
                          {c.financials.netFinancialGap.toLocaleString('en-US')} ج.م
                        </div>
                        <div className="text-[11px] text-slate-400 font-sans">عجز شهري</div>
                      </td>

                      {/* Canonical Case Status Badge + Quiet Completeness Indicator */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className={statusMeta.badgeClassName}>{statusMeta.label}</span>
                          <span className="text-xs text-slate-500 tabular-nums">
                            {completeness.completenessPercentage}%
                          </span>
                        </div>
                      </td>

                      {/* Unified Numeric Priority (1–5) */}
                      <td className="py-3.5 px-3 whitespace-nowrap tabular-nums">
                        <span className={priorityInfo.tableTextClassName}>
                          {priorityInfo.badgeText}
                        </span>
                      </td>

                      {/* Researcher & Visit Date */}
                      <td className="py-3.5 px-3">
                        <div className="text-slate-700 font-medium">{c.assignedResearcher}</div>
                        <div className="text-[11px] mt-0.5">
                          {canonicalStatus === 'draft' && !c.lastVisitDate ? (
                            <span className="text-slate-400">لم يتم النزول</span>
                          ) : canonicalStatus === 'needs_update' ? (
                            <span className="text-amber-700 font-medium tabular-nums">
                              {c.lastVisitDate || 'غير مسجل'} · تحديث دوري
                            </span>
                          ) : (
                            <span className="text-slate-400 tabular-nums">
                              {c.lastVisitDate || 'غير مسجل'}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Calm Actions */}
                      <td className="py-3.5 px-4 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedCaseId(c.id)}
                            className="px-2 py-1.5 rounded-lg text-slate-600 hover:text-[var(--brand-primary)] hover:bg-slate-100/80 transition-colors inline-flex items-center gap-1 font-medium text-xs whitespace-nowrap cursor-pointer"
                            title="عرض تفاصيل الأسرة"
                          >
                            <Eye size={14} className="text-slate-400" />
                            <span>التفاصيل</span>
                          </button>

                          {isDeletedCase ? null : canonicalStatus === 'pending_review' ? (
                            <button
                              type="button"
                              onClick={() => setReviewApprovalModalCase(c)}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/80 hover:border-[var(--brand-tint-border)] hover:text-[var(--brand-primary)] hover:bg-slate-50 text-slate-700 transition-colors inline-flex items-center gap-1.5 font-medium text-xs whitespace-nowrap cursor-pointer"
                              title="مراجعة واعتماد التقرير الميداني"
                            >
                              <ShieldCheck size={14} className="text-slate-400" />
                              <span>فحص واعتماد</span>
                            </button>
                          ) : canonicalStatus === 'needs_revision' ? (
                            <button
                              type="button"
                              onClick={() => setReviewApprovalModalCase(c)}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/80 hover:border-[var(--brand-tint-border)] hover:text-[var(--brand-primary)] hover:bg-slate-50 text-slate-700 transition-colors inline-flex items-center gap-1.5 font-medium text-xs whitespace-nowrap cursor-pointer"
                              title="متابعة استكمال الملاحظات"
                            >
                              <RotateCcw size={14} className="text-slate-400" />
                              <span>متابعة التعديل</span>
                            </button>
                          ) : permissions.canManageCases ? (
                            <>
                              <button
                                type="button"
                                onClick={() => openFieldSurvey(c.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/80 hover:border-[var(--brand-tint-border)] hover:text-[var(--brand-primary)] hover:bg-slate-50 text-slate-700 transition-colors inline-flex items-center gap-1.5 font-medium text-xs whitespace-nowrap cursor-pointer"
                                title={
                                  canonicalStatus === 'draft'
                                    ? 'بدء النزول الميداني للأسرة'
                                    : 'تسجيل بحث ميداني جديد'
                                }
                              >
                                <MapPin size={14} className="text-slate-400" />
                                <span>{canonicalStatus === 'draft' ? 'بدء بحث' : 'بحث ميداني'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingCase(c)}
                                className="px-2 py-1.5 rounded-lg text-slate-500 hover:text-[var(--brand-primary)] hover:bg-slate-100/80 transition-colors inline-flex items-center gap-1 font-medium text-xs whitespace-nowrap cursor-pointer"
                                title="تعديل بيانات الأسرة"
                              >
                                <FileText size={14} className="text-slate-400" />
                                <span>تعديل</span>
                              </button>
                            </>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      </motion.div>

      {/* Case Review and Approval Modal */}
      <CaseReviewApprovalModal
        caseItem={reviewApprovalModalCase}
        isOpen={reviewApprovalModalCase !== null}
        onClose={() => setReviewApprovalModalCase(null)}
      />
    </>
  );
}
