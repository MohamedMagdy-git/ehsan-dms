'use client';

import React, { useState } from 'react';
import { motion, MotionConfig, useReducedMotion } from 'motion/react';
import { useAuth } from '@/context/auth-context';
import { useApp } from '@/context/app-context';
import { useScopedData } from '@/hooks/use-scoped-data';
import { useToast } from '@/context/toast-context';
import { BeneficiaryCase, FieldVisit } from '@/types';
import {
  CASE_STATUS_META,
  getDataUpdateIntervalDays,
  normalizeCaseStatus,
} from '@/lib/case-status';
import {
  Clock,
  Plus,
  CheckCircle2,
  FileText,
  Search,
  Eye,
  Camera,
  MapPin,
  Volume2,
  RotateCcw,
  UserPlus,
  X,
  MessageSquare,
  History,
  Calendar,
  Wallet,
  Users,
  DoorOpen,
  AlertCircle,
  BookOpen,
  Scale,
} from 'lucide-react';
import { CustomSelect } from '@/components/ui/custom-select';

const RESEARCHER_REMINDER_DISMISSED_KEY = 'ehsan_researcher_reminder_dismissed_v1';

function getResearcherInitial(name?: string): string {
  if (!name) return 'ب';
  const cleaned = name.replace(/^(أ\.|م\.|د\.)\s*/u, '').trim();
  return cleaned.charAt(0) || name.charAt(0) || 'ب';
}

function getCasePrimaryCategoryTag(c: BeneficiaryCase): string {
  const intakeMatch = c.notes?.match(/\[طلب جديد - الاحتياج:\s*([^\]]+)\]/u);
  const rawType = [
    c.recommendedAssistanceType,
    c.surveyAnswers?.mobileSurvey?.section6?.needDescription,
    intakeMatch?.[1],
  ]
    .filter(Boolean)
    .join(' ');

  if (c.vulnerability?.isOrphanHousehold || (c.vulnerability?.orphanCount ?? 0) > 0 || /أيتام|يتيم/u.test(rawType)) {
    return 'أيتام ومعيلات';
  }
  if (/ديون|غارم/u.test(rawType)) {
    return 'سداد ديون';
  }
  if (
    c.vulnerability?.housingCondition === 'dilapidated_urgent' ||
    /سكن|ترميم|تسقيف/u.test(rawType)
  ) {
    return 'ترميم سكن';
  }
  if (c.vulnerability?.workCapacity === 'none' || /عجز كلي/u.test(rawType)) {
    return 'عجز كلي';
  }
  if (
    c.vulnerability?.hasChronicIllness ||
    /علاج|مرض|أدوية|طبي|صحي/u.test(rawType)
  ) {
    return 'أمراض مزمنة';
  }
  if (
    /غذائية|إطعام|غذاء/u.test(rawType) ||
    c.vulnerability?.foodInsecurityLevel === 'severe'
  ) {
    return 'مساعدات غذائية';
  }
  if (/كفالة|مالية|معيشة|نقدية/u.test(rawType)) {
    return 'كفالة شهرية';
  }
  if (rawType.trim()) {
    const words = rawType
      .replace(/[()[\]+·/-]/gu, ' ')
      .trim()
      .split(/\s+/u)
      .filter(Boolean);
    if (words.length > 0) {
      return words.slice(0, 2).join(' ');
    }
  }
  return 'كفالة شهرية';
}

function parseRevisionItems(rawNote?: string): string[] {
  if (!rawNote) return [];
  const cleanedHeader = rawNote
    .replace(/^\[إرجاع لاستكمال النواقص\]:?\s*/u, '')
    .replace(/^ملاحظات الإدارة لاستكمال الملف:?\s*/u, '')
    .trim();

  const rawLines = cleanedHeader
    .split(/\r?\n|(?=\s*•\s*)|(?=\s+-\s+)|(?=\s+س\d+\s*:)/u)
    .map((line) => line.replace(/^[-•*]\s*/u, '').trim())
    .filter(Boolean);

  const filteredLines = rawLines.filter(
    (line) =>
      !/^يرجى استكمال وتعديل نواقص البحث الميداني التالية:?$/u.test(line) &&
      !/^ملاحظات الإدارة لاستكمال الملف:?$/u.test(line)
  );

  return filteredLines.length > 0 ? filteredLines : rawLines;
}

interface FieldResearchTaskCardProps {
  caseItem: BeneficiaryCase;
  variant: 'first_visit' | 'revision' | 'overdue';
  notesCount: number;
  visitsCount: number;
  onOpenDetails: (caseId: string) => void;
  onOpenNotes: (caseId: string) => void;
  onStartSurvey: (caseId: string) => void;
}

function FieldResearchTaskCard({
  caseItem: c,
  variant,
  notesCount,
  visitsCount,
  onOpenDetails,
  onOpenNotes,
  onStartSurvey,
}: FieldResearchTaskCardProps) {
  const estimatedNeed =
    c.financials?.estimatedAssistanceNeed ||
    c.financials?.netFinancialGap ||
    0;
  const familyCount = c.householdMembers?.length || 1;
  const researcherName = c.assignedResearcher || 'مش متحدد';

  const statusMeta =
    variant === 'first_visit'
      ? CASE_STATUS_META.draft
      : variant === 'revision'
      ? CASE_STATUS_META.needs_revision
      : CASE_STATUS_META.needs_update;

  const primaryCtaLabel =
    variant === 'revision'
      ? 'استكمال البحث'
      : variant === 'overdue'
      ? 'تحديث الزيارة'
      : 'ابدأ بحث حالة';

  const revisionInstruction =
    variant === 'revision'
      ? c.adminRevisionNote || c.notes?.split('\n\n')[0]
      : undefined;

  const revisionItems = parseRevisionItems(revisionInstruction);
  const primaryCategoryTag = getCasePrimaryCategoryTag(c);

  return (
    <article className="p-5 bg-white rounded-2xl border border-slate-200/80 hover:border-slate-300/90 transition-colors shadow-none flex flex-col justify-between gap-4 h-full">
      <div className="space-y-3.5">
        {/* 1. Card Header: Row 1 (Name | Visit Badge) + Row 2 (Location | Case Code & Primary Category Tag) */}
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2.5">
            <button
              type="button"
              onClick={() => onOpenDetails(c.id)}
              className="font-bold text-base text-slate-900 hover:text-[var(--brand-primary)] transition-colors text-right cursor-pointer leading-snug min-w-0 truncate"
            >
              {c.fullName}
            </button>

            <span
              className={`${statusMeta.badgeClassName} whitespace-nowrap shrink-0`}
            >
              {statusMeta.label}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex items-center gap-1.5 min-w-0">
              <MapPin size={13} className="text-slate-400 shrink-0" />
              <span className="truncate">
                {c.governorate} · {c.district}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {primaryCategoryTag && (
                <span className="inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100/90 text-slate-700 border border-slate-200/70 whitespace-nowrap">
                  {primaryCategoryTag}
                </span>
              )}
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200/80 text-[11px] font-medium tabular-nums shrink-0">
                {c.code}
              </span>
            </div>
          </div>
        </div>

        {/* 2. Financial Need Summary Row (Clean Flat Bento Strip) */}
        <div className="px-3.5 py-2.5 rounded-xl bg-slate-50/80 border border-slate-200/70 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Wallet size={14} className="text-slate-400 shrink-0" />
            <span className="text-slate-500">الاحتياج التقديري:</span>
            <strong className="text-sm font-bold text-slate-900 tabular-nums">
              {estimatedNeed.toLocaleString('en-US')} ج.م
            </strong>
          </div>

          <span className="inline-flex items-center gap-1 text-slate-500 tabular-nums shrink-0">
            <Users size={13} className="text-slate-400 shrink-0" />
            <span>
              {familyCount} {familyCount === 1 ? 'فرد' : 'أفراد'}
            </span>
          </span>
        </div>

        {/* Management Revision Note (Only in revision tab) */}
        {revisionItems.length > 0 && (
          <div className="bg-amber-50/60 border border-amber-200/60 rounded-xl p-3 text-xs space-y-2">
            <strong className="block text-xs font-bold text-amber-900">
              ملاحظات الإدارة لاستكمال الملف:
            </strong>
            <ul className="space-y-1.5 text-amber-900/90 leading-relaxed">
              {revisionItems.map((item, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="text-amber-700 font-bold select-none shrink-0">
                    •
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* 3. Micro-Metadata Bar (Icon + Quick Metrics Row) */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 pt-0.5">
          <button
            type="button"
            onClick={() => onOpenNotes(c.id)}
            title="فتح ملاحظات الحالة"
            className="inline-flex items-center gap-1.5 hover:text-[var(--brand-primary)] transition-colors cursor-pointer tabular-nums"
          >
            <MessageSquare size={13} className="text-slate-400 shrink-0" />
            <span>
              {notesCount}{' '}
              {notesCount === 1
                ? 'ملاحظة'
                : notesCount === 2
                ? 'ملاحظتان'
                : 'ملاحظات'}
            </span>
          </button>

          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>

          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <History size={13} className="text-slate-400 shrink-0" />
            <span>
              {visitsCount === 0
                ? '0 زيارات سابقة'
                : visitsCount === 1
                ? 'زيارة سابقة واحدة'
                : `${visitsCount} زيارات سابقة`}
            </span>
          </span>

          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>

          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Calendar size={13} className="text-slate-400 shrink-0" />
            {variant === 'overdue' && c.lastVisitDate ? (
              <span>آخر نزول: {c.lastVisitDate}</span>
            ) : (
              <span>تسجيل: {c.registrationDate}</span>
            )}
          </span>
        </div>
      </div>

      {/* 4. Balanced Footer Bar: Assigned Researcher + Actions */}
      <div className="pt-3.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-6 h-6 rounded-full bg-slate-100 border border-slate-200/80 text-slate-700 font-bold text-[11px] flex items-center justify-center shrink-0 select-none"
            aria-hidden="true"
          >
            {getResearcherInitial(researcherName)}
          </span>
          <div className="min-w-0 text-xs">
            <span className="text-slate-400 ml-1">الباحث:</span>
            <strong className="text-slate-700 font-semibold truncate">
              {researcherName}
            </strong>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          <button
            type="button"
            onClick={() => onOpenDetails(c.id)}
            className="px-3.5 h-9 bg-slate-100 hover:bg-slate-200/80 text-slate-700 font-semibold rounded-xl transition-colors text-xs whitespace-nowrap cursor-pointer"
          >
            عرض الملف
          </button>
          <button
            type="button"
            onClick={() => onStartSurvey(c.id)}
            className="px-3.5 h-9 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white font-semibold rounded-xl transition-colors inline-flex items-center gap-1.5 text-xs whitespace-nowrap cursor-pointer"
          >
            <MapPin size={13} className="shrink-0" />
            <span>{primaryCtaLabel}</span>
          </button>
        </div>
      </div>
    </article>
  );
}

function getVisitStatusLabel(status: FieldVisit['status']): string {
  switch (status) {
    case 'completed':
      return 'تمت الزيارة';
    case 'scheduled':
      return 'بانتظار النزول';
    case 'overdue':
      return 'متأخرة عن موعدها';
  }
}

export function ResearchView() {
  const { user } = useAuth();
  const isResearcherPOV = user.role === 'researcher';
  const {
    addVisit,
    setSelectedCaseId,
    openCaseDetails,
    openFieldSurvey,
    caseNotes,
    scoringConfig,
  } = useApp();
  const { scopedCases: cases, scopedVisits: visits } = useScopedData();
  const { toast } = useToast();
  const prefersReducedMotion = useReducedMotion();
  const sectionTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.22, ease: 'easeOut' as const };
  const updateIntervalDays = getDataUpdateIntervalDays(scoringConfig);

  const getCaseNotesCount = (c: BeneficiaryCase): number => {
    const dedicatedCount = caseNotes.filter((n) => n.caseId === c.id).length;
    if (dedicatedCount > 0) return dedicatedCount;
    return c.notes && c.notes.trim() ? 1 : 0;
  };

  const getCaseVisitsCount = (caseId: string): number => {
    return visits.filter((v) => v.caseId === caseId).length;
  };

  const [activeTab, setActiveTab] = useState<'first_visit' | 'overdue' | 'revision' | 'all'>('first_visit');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewVisitModal, setShowNewVisitModal] = useState(false);
  const [isReminderDismissed, setIsReminderDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(RESEARCHER_REMINDER_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });

  const handleDismissReminder = () => {
    setIsReminderDismissed(true);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(RESEARCHER_REMINDER_DISMISSED_KEY, '1');
      } catch {
        // ignore storage errors
      }
    }
  };

  // New visit form state
  const [selectedCaseForVisit, setSelectedCaseForVisit] = useState(cases[0]?.id || '');
  const [visitDate, setVisitDate] = useState(new Date().toISOString().split('T')[0]);
  const [researcherName, setResearcherName] = useState('أ. هبة الشامي');
  const [observations, setObservations] = useState('');
  const [recommendedChanges, setRecommendedChanges] = useState('');

  const effectiveSelectedCaseId = cases.some((c) => c.id === selectedCaseForVisit)
    ? selectedCaseForVisit
    : cases[0]?.id || '';
  const effectiveResearcherName = isResearcherPOV ? user.name : researcherName;

  // الحالات الجديدة (مسودة) التي لم يسبق لها إجراء زيارة ميدانية أولى
  const firstVisitCases = cases.filter(
    (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'draft'
  );

  // تحديث البيانات: الحالات المعتمدة التي تجاوزت مدة التحديث الدوري
  const overdueCases = cases.filter(
    (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'needs_update'
  );
  const needsRevisionCases = cases.filter(
    (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'needs_revision'
  );

  const filteredVisits = visits.filter((v) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      v.caseName.toLowerCase().includes(q) ||
      v.caseCode.toLowerCase().includes(q) ||
      v.researcherName.toLowerCase().includes(q) ||
      v.observations.toLowerCase().includes(q)
    );
  });

  const handleCreateVisit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetCase = cases.find((c) => c.id === effectiveSelectedCaseId);
    if (!targetCase) return;

    const nextDate = new Date(visitDate);
    nextDate.setDate(nextDate.getDate() + updateIntervalDays);

    addVisit({
      caseId: targetCase.id,
      caseCode: targetCase.code,
      caseName: targetCase.fullName,
      researcherName: effectiveResearcherName,
      researcherId: isResearcherPOV ? user.researcherId || undefined : undefined,
      visitDate,
      scheduledNextDate: nextDate.toISOString().split('T')[0],
      status: 'completed',
      observations: observations.trim() || 'تم النزول والمعاينة على الطبيعة والتأكد من وضع الأسرة.',
      recommendedChanges: recommendedChanges.trim() || 'استمرار المساعدة الشهرية زي ما هي.',
      attachmentsCount: 1,
    });

    toast.success('تم تسجيل الزيارة الميدانية وتحديث ملف الحالة بنجاح');
    setShowNewVisitModal(false);
    setObservations('');
    setRecommendedChanges('');
  };

  return (
    <>
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={sectionTransition}
        className="space-y-5 w-full min-w-0"
      >
        {/* Top Action & Summary Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 tabular-nums">
          <span className="font-semibold text-slate-800">
            {isResearcherPOV ? 'حالاتي وزياراتي' : 'ملخص المتابعة'}
          </span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span className={firstVisitCases.length > 0 ? 'font-medium text-[var(--brand-primary)]' : ''}>
            مسودات (زيارة أولى): {firstVisitCases.length}
          </span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span className={needsRevisionCases.length > 0 ? 'font-medium text-amber-700' : ''}>
            استكمال البيانات: {needsRevisionCases.length}
          </span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span className={overdueCases.length > 0 ? 'font-medium text-amber-700' : ''}>
            تحديث البيانات: {overdueCases.length}
          </span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span>سجل الزيارات: {visits.length}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openFieldSurvey()}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MapPin size={15} />
            <span>ابدأ بحث حالة</span>
          </button>
          <button
            type="button"
            onClick={() => setShowNewVisitModal(true)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg border border-slate-200/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus size={15} className="text-slate-400" />
            <span>تسجيل زيارة سريعة</span>
          </button>
        </div>
      </div>

      {/* Compact Dismissible Quranic Reminder Banner */}
      {!isReminderDismissed && (
        <div className="bg-white border border-slate-200 rounded-2xl px-6 py-4 shadow-none space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <BookOpen size={16} className="text-[var(--brand-primary)] shrink-0" />
              <span className="font-semibold text-slate-800 text-xs sm:text-sm">تذكرة الباحث الميداني</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200/80 shrink-0">
              سورة الحجرات · الآية 6
            </span>
          </div>

          <div className="py-1">
            <blockquote className="font-quran leading-loose text-slate-900 text-base sm:text-lg text-right">
              <span className="text-amber-600 font-serif font-normal select-none ml-1.5">﴿</span>
              يَا أَيُّهَا الَّذِينَ آمَنُوا إِن جَاءَكُمْ فَاسِقٌ بِنَبَإٍ فَتَبَيَّنُوا أَن تُصِيبُوا قَوْمًا بِجَهَالَةٍ
              <span className="text-amber-600 font-serif font-normal select-none mr-1.5">﴾</span>
            </blockquote>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 text-xs text-slate-600 leading-relaxed min-w-0">
              <Scale size={14} className="text-slate-400 shrink-0" />
              <span>المعاينة الميدانية الواقعية وفحص المستندات بتجرد يحمي حقوق الأسر الأشد احتياجاً ويضمن وصول الدعم لمستحقيه.</span>
            </div>
            <button
              type="button"
              onClick={handleDismissReminder}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-slate-600 transition-colors shrink-0 cursor-pointer"
              title="إخفاء التذكرة"
              aria-label="إخفاء تذكرة الباحث الميداني"
            >
              <span>إخفاء</span>
              <X size={13} />
            </button>
          </div>
        </div>
      )}

      {/* Tabs / Filter Navigation */}
      <MotionConfig reducedMotion="user">
        <motion.div
          layoutScroll
          role="tablist"
          aria-label="تبويبات الزيارات الميدانية"
          className="relative flex items-center gap-1 border-b border-slate-200/80 text-xs font-semibold overflow-x-auto"
        >
          {[
            {
              id: 'first_visit' as const,
              label: `مسودات (زيارة أولى) (${firstVisitCases.length})`,
              icon: UserPlus,
            },
            {
              id: 'overdue' as const,
              label: `تحديث البيانات (تجاوزت ${updateIntervalDays} يوم) (${overdueCases.length})`,
              icon: Clock,
            },
            {
              id: 'revision' as const,
              label: `استكمال البيانات (${needsRevisionCases.length})`,
              icon: RotateCcw,
            },
            {
              id: 'all' as const,
              label: `سجل الزيارات (${visits.length})`,
              icon: FileText,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`relative min-h-[44px] py-2.5 px-4 transition-colors duration-200 flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  isActive
                    ? 'text-[var(--brand-primary)]'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon
                  size={15}
                  className={`transition-colors duration-200 ${
                    isActive ? 'text-[var(--brand-primary)]' : 'text-slate-400'
                  }`}
                />
                <span>{tab.label}</span>
                {isActive && (
                  <motion.span
                    layoutId="research-active-tab-indicator"
                    aria-hidden="true"
                    transition={{
                      type: 'spring',
                      stiffness: 420,
                      damping: 36,
                      mass: 0.7,
                    }}
                    className="pointer-events-none absolute bottom-0 inset-x-0 h-[2px] bg-[var(--brand-primary)] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </motion.div>
      </MotionConfig>

      {/* First Visit Cases Tab (New Intake Requests Awaiting Initial Field Research) */}
      {activeTab === 'first_visit' && (
        <motion.div
          key="first_visit"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={sectionTransition}
          className="space-y-4"
        >
          <div className="bg-[var(--brand-primary)]/[0.03] border border-[var(--brand-tint-border)] rounded-2xl p-4 shadow-none">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-[var(--brand-tint)] text-[var(--brand-primary)] flex items-center justify-center shrink-0">
                <UserPlus size={15} className="shrink-0" />
              </span>
              <h3 className="text-sm font-bold text-slate-800">
                مسودات بانتظار الزيارة الميدانية الأولى
              </h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed mt-1.5">
              الحالات المسجلة حديثاً وبانتظار النزول الميداني الأول وتقييم الوضع قبل إرسالها للمراجعة.
            </p>
          </div>

          {firstVisitCases.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-xl border border-slate-200/80 shadow-none text-slate-500">
              <CheckCircle2 size={28} className="mx-auto text-slate-400 mb-2" />
              <p className="font-semibold text-sm text-slate-800">مفيش حالات جديدة بانتظار الزيارة الأولى</p>
              <p className="text-xs text-slate-500 mt-1">تمت زيارة وبحث جميع الطلبات المسجلة حديثاً.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {firstVisitCases.map((c) => (
                <FieldResearchTaskCard
                  key={c.id}
                  caseItem={c}
                  variant="first_visit"
                  notesCount={getCaseNotesCount(c)}
                  visitsCount={getCaseVisitsCount(c.id)}
                  onOpenDetails={(id) => setSelectedCaseId(id)}
                  onOpenNotes={(id) => openCaseDetails(id, 'notes')}
                  onStartSurvey={(id) => openFieldSurvey(id)}
                />
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* Returned Cases for Revision Tab */}
      {activeTab === 'revision' && (
        <motion.div
          key="revision"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={sectionTransition}
          className="space-y-4"
        >
          <div className="bg-amber-50/40 border border-amber-200/60 rounded-2xl p-4 shadow-none">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-amber-100/80 text-amber-800 flex items-center justify-center shrink-0">
                <AlertCircle size={15} className="shrink-0" />
              </span>
              <h3 className="text-sm font-bold text-slate-800">
                حالات راجعة من الإدارة لتكملة بياناتها
              </h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed mt-1.5">
              راجع ملاحظات المدير على كل حالة وعدّل البيانات المطلوبة عشان تتبعت تاني للاعتماد.
            </p>
          </div>

          {needsRevisionCases.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-xl border border-slate-200/80 shadow-none text-slate-500">
              <CheckCircle2 size={28} className="mx-auto text-slate-400 mb-2" />
              <p className="font-semibold text-sm text-slate-800">مفيش حالات راجعة لتكملة نواقص</p>
              <p className="text-xs text-slate-500 mt-1">كل الأبحاث الميدانية كاملة أو معتمدة حالياً.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {needsRevisionCases.map((c) => (
                <FieldResearchTaskCard
                  key={c.id}
                  caseItem={c}
                  variant="revision"
                  notesCount={getCaseNotesCount(c)}
                  visitsCount={getCaseVisitsCount(c.id)}
                  onOpenDetails={(id) => setSelectedCaseId(id)}
                  onOpenNotes={(id) => openCaseDetails(id, 'notes')}
                  onStartSurvey={(id) => openFieldSurvey(id)}
                />
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* Overdue Cases Alert List */}
      {activeTab === 'overdue' && (
        <motion.div
          key="overdue"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={sectionTransition}
          className="space-y-4"
        >
          <div className="bg-amber-50/40 border border-amber-200/60 rounded-2xl p-4 shadow-none">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-amber-100/80 text-amber-700 flex items-center justify-center shrink-0">
                <Clock size={15} className="shrink-0" />
              </span>
              <h3 className="text-sm font-bold text-slate-800">
                تحديث البيانات الدوري (كل {updateIntervalDays} يوم)
              </h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed mt-1.5">
              الحالات دي عدى عليها {updateIntervalDays} يوم من آخر نزول ومحتاجة زيارة تحديث للتأكد من وضع الدخل والظروف المعيشية والصحية.
            </p>
          </div>

          {overdueCases.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-xl border border-slate-200/80 shadow-none text-slate-500">
              <CheckCircle2 size={28} className="mx-auto text-slate-400 mb-2" />
              <p className="font-semibold text-sm text-slate-800">كل الحالات متحدثة ومفيش مواعيد متأخرة</p>
              <p className="text-xs text-slate-500 mt-1">مفيش حالات عدى عليها {updateIntervalDays} يوم من غير متابعة دلوقتي.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {overdueCases.map((c) => (
                <FieldResearchTaskCard
                  key={c.id}
                  caseItem={c}
                  variant="overdue"
                  notesCount={getCaseNotesCount(c)}
                  visitsCount={getCaseVisitsCount(c.id)}
                  onOpenDetails={(id) => setSelectedCaseId(id)}
                  onOpenNotes={(id) => openCaseDetails(id, 'notes')}
                  onStartSurvey={(id) => openFieldSurvey(id)}
                />
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* Completed Visits Archive */}
      {activeTab === 'all' && (
        <motion.div
          key="all"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={sectionTransition}
          className="space-y-4"
        >
          <div className="p-3 bg-white rounded-xl border border-slate-200/80 shadow-none flex items-center gap-2.5">
            <Search size={16} className="text-slate-400 shrink-0" />
            <input
              type="text"
              placeholder="دوّر في سجل الزيارات باسم الأسرة، الكود، أو الباحث..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs text-slate-800 placeholder:text-slate-400 bg-transparent focus:outline-hidden"
            />
          </div>

          {filteredVisits.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-xl border border-slate-200/80 shadow-none text-slate-500">
              <FileText size={28} className="mx-auto text-slate-400 mb-2" />
              <p className="font-semibold text-sm text-slate-800">مفيش زيارات مطابقة للبحث</p>
              <p className="text-xs text-slate-500 mt-1">جرّب تدوّر باسم تاني أو امسح كلمة البحث.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredVisits.map((v) => {
                const linkedCase = cases.find((c) => c.id === v.caseId);
                const linkedStatusMeta = linkedCase
                  ? CASE_STATUS_META[
                      normalizeCaseStatus(
                        linkedCase.status,
                        linkedCase.isVisitOverdue
                      )
                    ]
                  : null;

                return (
                <div
                  key={v.id}
                  className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-none space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                    <div className="flex items-center flex-wrap gap-1.5">
                      <span className="font-bold text-slate-900 text-sm">{v.caseName}</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="text-xs text-slate-500 tabular-nums">
                        {v.caseCode}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="text-slate-500 text-xs">الباحث: {v.researcherName}</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      {linkedStatusMeta ? (
                        <span className={linkedStatusMeta.badgeClassName}>
                          {linkedStatusMeta.label}
                        </span>
                      ) : (
                        <span
                          className={`text-xs font-medium ${
                            v.status === 'overdue' ? 'text-rose-700 font-semibold' : 'text-slate-600'
                          }`}
                        >
                          {getVisitStatusLabel(v.status)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center flex-wrap gap-2 text-xs tabular-nums text-slate-500 shrink-0">
                      <span>تاريخ النزول: {v.visitDate}</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span>النزول الجاي: {v.scheduledNextDate}</span>
                    </div>
                  </div>

                  <div className="text-xs text-slate-700 leading-relaxed">
                    <strong className="text-slate-800 font-semibold block mb-0.5">
                      ملاحظات المعاينة على الطبيعة:
                    </strong>
                    {v.observations}
                  </div>

                  {/* Location and Voice Note if recorded */}
                  {(v.gpsLocation || v.voiceNoteUrl) && (
                    <div className="flex items-center gap-3 flex-wrap pt-1">
                      {v.gpsLocation && (
                        <a
                          href={v.gpsLocation.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[var(--brand-primary)] hover:underline"
                        >
                          <MapPin size={13} className="text-slate-400" />
                          <span>موقع موثق على الخريطة</span>
                        </a>
                      )}
                      {v.voiceNoteUrl && (
                        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-50/80 border border-slate-200/80 text-slate-600 text-xs font-medium">
                          <Volume2 size={13} className="text-slate-400" />
                          <span>ملاحظة صوتية مسجلة</span>
                          <audio src={v.voiceNoteUrl} controls className="h-6 w-32" />
                        </div>
                      )}
                    </div>
                  )}

                  <div className="text-xs bg-slate-50/80 p-3 rounded-lg border border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-slate-600 whitespace-pre-line leading-relaxed">
                      <strong className="text-slate-800 font-semibold">توصية الباحث:</strong>{' '}
                      {v.recommendedChanges}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedCaseId(v.caseId)}
                      className="text-xs font-semibold text-[var(--brand-primary)] hover:underline flex items-center gap-1 shrink-0 self-end sm:self-center cursor-pointer"
                    >
                      <span>فتح الملف</span>
                      <Eye size={13} />
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </motion.div>
      )}
      </motion.div>

      {/* New Field Visit Modal */}
      {showNewVisitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200/80">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-800 text-lg">تسجيل زيارة سريعة</h3>
                <p className="text-xs text-slate-500 mt-1">
                  تحديث بيانات الأسرة ومعاد المتابعة الجاي
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewVisitModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
                aria-label="إغلاق النافذة"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateVisit} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="space-y-1">
                <label className="text-slate-700 font-semibold">اختار الحالة *</label>
                <CustomSelect
                  value={effectiveSelectedCaseId}
                  onChange={setSelectedCaseForVisit}
                  options={cases.map((c) => ({
                    value: c.id,
                    label: `${c.fullName} (${c.code}) - ${c.district}`,
                  }))}
                  placeholder="اختار الحالة..."
                  ariaLabel="اختار الحالة"
                  triggerClassName="rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-slate-700 font-semibold">تاريخ النزول *</label>
                  <input
                    type="date"
                    required
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-lg tabular-nums text-xs text-slate-800 focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-slate-700 font-semibold">اسم الباحث *</label>
                  {isResearcherPOV ? (
                    <div className="w-full p-2.5 bg-slate-50 border border-slate-200/80 rounded-lg text-xs text-slate-800 font-semibold flex items-center justify-between gap-2">
                      <span className="truncate">{user.name}</span>
                      <span className="text-[10px] font-medium text-slate-500 shrink-0">تلقائي</span>
                    </div>
                  ) : (
                    <input
                      type="text"
                      required
                      value={researcherName}
                      onChange={(e) => setResearcherName(e.target.value)}
                      className="w-full p-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]"
                    />
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-slate-700 font-semibold">
                  ملخص المعاينة وظروف المعيشة *
                </label>
                <textarea
                  required
                  rows={3}
                  value={observations}
                  onChange={(e) => setObservations(e.target.value)}
                  placeholder="اوصف حالة السكن، شغل الأسرة باليومية، ومصاريف العلاج الفعلية..."
                  className="w-full p-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-700 font-semibold">التوصية بالمبلغ ونوع المساعدة</label>
                <textarea
                  rows={2}
                  value={recommendedChanges}
                  onChange={(e) => setRecommendedChanges(e.target.value)}
                  placeholder="مثال: زيادة المساعدة لـ 3,000 ج.م عشان مصاريف العلاج، مع كرتونة مواد غذائية..."
                  className="w-full p-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]"
                />
              </div>

              <div className="p-3 bg-slate-50/80 border border-slate-200/80 rounded-lg text-slate-600 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs">
                  <Camera size={15} className="text-slate-400" />
                  <span>إرفاق صور المعاينة والأوراق المطلوبة</span>
                </span>
                <span className="text-slate-500 text-xs">مرفق موثق</span>
              </div>

              <div className="pt-3 border-t border-slate-200/80 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewVisitModal(false)}
                  className="px-4 py-2 border border-slate-200/80 hover:bg-slate-50 text-slate-700 rounded-lg font-semibold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white rounded-lg font-semibold cursor-pointer"
                >
                  حفظ وتجديد ({updateIntervalDays} يوم)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
