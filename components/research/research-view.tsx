'use client';

import React, { useState, useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useAuth } from '@/context/auth-context';
import { useApp } from '@/context/app-context';
import { useScopedData } from '@/hooks/use-scoped-data';
import { useToast } from '@/context/toast-context';
import { getDataUpdateIntervalDays, normalizeCaseStatus } from '@/lib/case-status';
import { Clock, Plus, CheckCircle2, MapPin, UserPlus, AlertCircle } from 'lucide-react';
import { CaseReviewApprovalModal } from '@/components/cases/case-review-approval-modal';
import { FieldResearchTaskCard } from './field-research-task-card';
import { QuickVisitModal } from './quick-visit-modal';
import { ResearchReminderBanner } from './research-reminder-banner';
import { ResearchTabsNav, type ResearchTabId } from './research-tabs-nav';
import { ResearchVisitsArchive } from './research-visits-archive';
import { getAccessibleCaseNotesCount } from './research-notes-helpers';

const RESEARCHER_REMINDER_DISMISSED_KEY = 'ehsan_researcher_reminder_dismissed_v1';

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
    researchTargetTab,
    setResearchTargetTab,
  } = useApp();
  const { scopedCases: cases, scopedVisits: visits } = useScopedData();
  const { toast } = useToast();
  const prefersReducedMotion = useReducedMotion();
  const sectionTransition = prefersReducedMotion ? { duration: 0 } : { duration: 0.22, ease: 'easeOut' as const };
  const updateIntervalDays = getDataUpdateIntervalDays(scoringConfig);

  const getCaseNotesCount = (caseId: string): number => getAccessibleCaseNotesCount(caseId, caseNotes, user);
  const getCaseVisitsCount = (caseId: string): number => visits.filter((v) => v.caseId === caseId).length;

  const [activeTab, setActiveTab] = useState<ResearchTabId>(() => researchTargetTab || 'first_visit');
  const [consumedTargetTab, setConsumedTargetTab] = useState<ResearchTabId | null>(researchTargetTab);

  if (researchTargetTab && researchTargetTab !== consumedTargetTab) {
    setConsumedTargetTab(researchTargetTab);
    setActiveTab(researchTargetTab);
  }

  useEffect(() => {
    if (researchTargetTab) {
      setResearchTargetTab(null);
    }
  }, [researchTargetTab, setResearchTargetTab]);

  const [searchQuery, setSearchQuery] = useState('');
  const [showNewVisitModal, setShowNewVisitModal] = useState(false);
  const [reviewCaseId, setReviewCaseId] = useState<string | null>(null);
  const reviewCase = reviewCaseId ? cases.find((c) => c.id === reviewCaseId) ?? null : null;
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
    try {
      window.localStorage.setItem(RESEARCHER_REMINDER_DISMISSED_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  const [selectedCaseForVisit, setSelectedCaseForVisit] = useState(cases[0]?.id || '');
  const [visitDate, setVisitDate] = useState(new Date().toISOString().split('T')[0]);
  const [researcherName, setResearcherName] = useState('أ. هبة الشامي');
  const [observations, setObservations] = useState('');
  const [recommendedChanges, setRecommendedChanges] = useState('');

  const effectiveSelectedCaseId = cases.some((c) => c.id === selectedCaseForVisit) ? selectedCaseForVisit : cases[0]?.id || '';
  const effectiveResearcherName = isResearcherPOV ? user.name : researcherName;

  const firstVisitCases = cases.filter((c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'draft');
  const overdueCases = cases.filter((c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'needs_update');
  const needsRevisionCases = cases.filter((c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'needs_revision');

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

  const renderTaskGrid = (
    list: typeof firstVisitCases,
    variant: 'first_visit' | 'revision' | 'overdue',
    emptyTitle: string,
    emptySub: string
  ) =>
    list.length === 0 ? (
      <div className="p-8 text-center bg-white rounded-xl border border-slate-200/80 shadow-none text-slate-500">
        <CheckCircle2 size={28} className="mx-auto text-slate-400 mb-2" />
        <p className="font-semibold text-sm text-slate-800">{emptyTitle}</p>
        <p className="text-xs text-slate-500 mt-1">{emptySub}</p>
      </div>
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {list.map((c) => (
          <FieldResearchTaskCard
            key={c.id}
            caseItem={c}
            variant={variant}
            notesCount={getCaseNotesCount(c.id)}
            visitsCount={getCaseVisitsCount(c.id)}
            onOpenDetails={(id) => setSelectedCaseId(id)}
            onOpenNotes={(id) => openCaseDetails(id, 'notes')}
            onOpenVisits={(id) => openCaseDetails(id, 'visits')}
            onStartSurvey={(id) => openFieldSurvey(id)}
            onOpenReview={(id) => setReviewCaseId(id)}
          />
        ))}
      </div>
    );

  return (
    <>
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={sectionTransition}
        className="space-y-5 w-full min-w-0"
      >
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 tabular-nums">
            <span className="font-semibold text-slate-800">{isResearcherPOV ? 'حالاتي وزياراتي' : 'ملخص المتابعة'}</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className={firstVisitCases.length > 0 ? 'font-medium text-[var(--brand-primary)]' : ''}>مسودات (زيارة أولى): {firstVisitCases.length}</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className={needsRevisionCases.length > 0 ? 'font-medium text-amber-700' : ''}>استكمال البيانات: {needsRevisionCases.length}</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className={overdueCases.length > 0 ? 'font-medium text-amber-700' : ''}>تحديث البيانات: {overdueCases.length}</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span>سجل الزيارات: {visits.length}</span>
          </div>

          <div className="flex items-center gap-2">
            <button type="button" onClick={() => openFieldSurvey()} className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 h-9 px-4 text-xs font-medium text-white bg-[#005756] hover:bg-[#004746] rounded-xl shadow-none transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              <MapPin size={15} />
              <span>ابدأ بحث حالة</span>
            </button>
            <button type="button" onClick={() => setShowNewVisitModal(true)} className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 h-9 px-4 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl shadow-none transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              <Plus size={15} className="text-slate-400" />
              <span>تسجيل زيارة سريعة</span>
            </button>
          </div>
        </div>

        {!isReminderDismissed && <ResearchReminderBanner onDismiss={handleDismissReminder} />}

        <ResearchTabsNav
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          firstVisitCount={firstVisitCases.length}
          overdueCount={overdueCases.length}
          revisionCount={needsRevisionCases.length}
          visitsCount={visits.length}
          updateIntervalDays={updateIntervalDays}
        />

        {activeTab === 'first_visit' && (
          <motion.div key="first_visit" initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={sectionTransition} className="space-y-4">
            <div className="bg-[var(--brand-primary)]/[0.03] border border-[var(--brand-tint-border)] rounded-2xl p-4 shadow-none">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-[var(--brand-tint)] text-[var(--brand-primary)] flex items-center justify-center shrink-0"><UserPlus size={15} className="shrink-0" /></span>
                <h3 className="text-sm font-bold text-slate-800">مسودات بانتظار الزيارة الميدانية الأولى</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed mt-1.5">الحالات المسجلة حديثاً وبانتظار النزول الميداني الأول وتقييم الوضع قبل إرسالها للمراجعة.</p>
            </div>
            {renderTaskGrid(firstVisitCases, 'first_visit', 'مفيش حالات جديدة بانتظار الزيارة الأولى', 'تمت زيارة وبحث جميع الطلبات المسجلة حديثاً.')}
          </motion.div>
        )}

        {activeTab === 'revision' && (
          <motion.div key="revision" initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={sectionTransition} className="space-y-4">
            <div className="bg-amber-50/40 border border-amber-200/60 rounded-2xl p-4 shadow-none">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-amber-100/80 text-amber-800 flex items-center justify-center shrink-0"><AlertCircle size={15} className="shrink-0" /></span>
                <h3 className="text-sm font-bold text-slate-800">حالات راجعة من الإدارة لتكملة بياناتها</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed mt-1.5">راجع ملاحظات المدير على كل حالة وعدّل البيانات المطلوبة عشان تتبعت تاني للاعتماد.</p>
            </div>
            {renderTaskGrid(needsRevisionCases, 'revision', 'مفيش حالات راجعة لتكملة نواقص', 'كل الأبحاث الميدانية كاملة أو معتمدة حالياً.')}
          </motion.div>
        )}

        {activeTab === 'overdue' && (
          <motion.div key="overdue" initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={sectionTransition} className="space-y-4">
            <div className="bg-amber-50/40 border border-amber-200/60 rounded-2xl p-4 shadow-none">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-amber-100/80 text-amber-700 flex items-center justify-center shrink-0"><Clock size={15} className="shrink-0" /></span>
                <h3 className="text-sm font-bold text-slate-800">تحديث البيانات الدوري (كل {updateIntervalDays} يوم)</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed mt-1.5">الحالات دي عدى عليها {updateIntervalDays} يوم من آخر نزول ومحتاجة زيارة تحديث للتأكد من وضع الدخل والظروف المعيشية والصحية.</p>
            </div>
            {renderTaskGrid(overdueCases, 'overdue', 'كل الحالات متحدثة ومفيش مواعيد متأخرة', `مفيش حالات عدى عليها ${updateIntervalDays} يوم من غير متابعة دلوقتي.`)}
          </motion.div>
        )}

        {activeTab === 'all' && (
          <motion.div key="all" initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={sectionTransition}>
            <ResearchVisitsArchive
              visits={filteredVisits}
              cases={cases}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onSelectCase={(id) => setSelectedCaseId(id)}
              onOpenReview={(id) => setReviewCaseId(id)}
            />
          </motion.div>
        )}
      </motion.div>

      <QuickVisitModal
        isOpen={showNewVisitModal}
        cases={cases}
        selectedCaseId={effectiveSelectedCaseId}
        onSelectCaseId={setSelectedCaseForVisit}
        visitDate={visitDate}
        onChangeVisitDate={setVisitDate}
        isResearcherPOV={isResearcherPOV}
        researcherDisplayName={user.name}
        researcherName={researcherName}
        onChangeResearcherName={setResearcherName}
        observations={observations}
        onChangeObservations={setObservations}
        recommendedChanges={recommendedChanges}
        onChangeRecommendedChanges={setRecommendedChanges}
        updateIntervalDays={updateIntervalDays}
        onClose={() => setShowNewVisitModal(false)}
        onSubmit={handleCreateVisit}
      />

      {reviewCase && (
        <CaseReviewApprovalModal
          key={reviewCase.id}
          caseItem={reviewCase}
          isOpen={reviewCase !== null}
          onSuccess={() => setReviewCaseId(null)}
          onClose={() => setReviewCaseId(null)}
        />
      )}
    </>
  );
}
