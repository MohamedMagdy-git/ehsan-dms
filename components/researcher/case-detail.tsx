'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Trash2 } from 'lucide-react';
import { useApp } from '@/context/app-context';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/context/toast-context';
import { RESEARCHER_DRAFT_EVENT } from '@/lib/researcher/offline-queue';
import { CaseStatus, type Case, type ChecklistItem } from '@/types/field-case';
import { CaseDetailBanners, CaseDetailHeader } from './case-detail/case-detail-header';
import { buildCaseDetailViewModel } from './case-detail/detail-helpers';
import { DocsTab, FinanceTab } from './case-detail/finance-docs-tabs';
import { HealthTab, MembersTab } from './case-detail/members-health-tabs';
import { NotesTab } from './case-detail/notes-tab';
import { OverviewTab } from './case-detail/overview-tab';
import { CaseSurveyTrackerSheet } from './case-survey-tracker-sheet';

export type DetailTab = 'overview' | 'members' | 'health' | 'finance' | 'docs' | 'notes';

const DELETE_DRAFT_HOLD_DURATION_MS = 950;

export interface CaseDetailProps {
  caseData: Case;
  checklistItems?: ChecklistItem[];
  initialTab?: DetailTab;
  onBack: () => void;
  onAction: () => void;
  onOpenStep?: (stepIndex: number) => void;
  onDeleteDraft?: () => void;
  hideHeader?: boolean;
}

const TABS: ReadonlyArray<{ id: DetailTab; label: string }> = [
  { id: 'overview', label: 'نظرة عامة' },
  { id: 'members', label: 'الأفراد' },
  { id: 'health', label: 'الصحة' },
  { id: 'finance', label: 'المالية' },
  { id: 'docs', label: 'المستندات' },
  { id: 'notes', label: 'الملاحظات' },
];

export function CaseDetail({
  caseData,
  checklistItems = [],
  initialTab = 'overview',
  onBack,
  onAction,
  onOpenStep,
  onDeleteDraft,
  hideHeader = false,
}: CaseDetailProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>(initialTab);
  const [slideDirection, setSlideDirection] = useState<1 | -1>(1);
  const [isTrackerOpen, setIsTrackerOpen] = useState(false);
  const [draftVersion, setDraftVersion] = useState(0);
  const [holdingDeleteCaseId, setHoldingDeleteCaseId] = useState<string | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const deleteHoldTimerRef = useRef<number | null>(null);
  const caseIdRef = useRef(caseData.id);
  const onDeleteDraftRef = useRef(onDeleteDraft);
  const tabButtonRefs = useRef<Partial<Record<DetailTab, HTMLButtonElement | null>>>({});
  const hasMountedTabEffectRef = useRef(false);

  const isHoldingDelete = holdingDeleteCaseId === caseData.id;

  useEffect(() => {
    caseIdRef.current = caseData.id;
  }, [caseData.id]);

  useEffect(() => {
    onDeleteDraftRef.current = onDeleteDraft;
  }, [onDeleteDraft]);

  const cancelDeleteHold = useCallback(() => {
    if (deleteHoldTimerRef.current !== null) {
      window.clearTimeout(deleteHoldTimerRef.current);
      deleteHoldTimerRef.current = null;
    }
    setHoldingDeleteCaseId(null);
  }, []);

  const startDeleteHold = useCallback(() => {
    if (!onDeleteDraftRef.current || deleteHoldTimerRef.current !== null) return;
    setHoldingDeleteCaseId(caseIdRef.current);
    deleteHoldTimerRef.current = window.setTimeout(() => {
      deleteHoldTimerRef.current = null;
      setHoldingDeleteCaseId(null);
      onDeleteDraftRef.current?.();
    }, DELETE_DRAFT_HOLD_DURATION_MS);
  }, []);

  useEffect(() => {
    if (deleteHoldTimerRef.current !== null) {
      window.clearTimeout(deleteHoldTimerRef.current);
      deleteHoldTimerRef.current = null;
    }
  }, [caseData.id]);

  useEffect(() => {
    return () => {
      if (deleteHoldTimerRef.current !== null) {
        window.clearTimeout(deleteHoldTimerRef.current);
        deleteHoldTimerRef.current = null;
      }
    };
  }, []);

  const handleDeletePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    startDeleteHold();
  };

  const handleDeleteKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.repeat) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      startDeleteHold();
    }
  };

  const handleDeleteKeyUp = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      cancelDeleteHold();
    }
  };
  const touchStateRef = useRef<{
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    active: boolean;
    cancelled: boolean;
  }>({
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    active: false,
    cancelled: false,
  });

  const switchTab = useCallback(
    (nextTab: DetailTab) => {
      if (nextTab === activeTab) return;
      const currentIdx = TABS.findIndex((t) => t.id === activeTab);
      const nextIdx = TABS.findIndex((t) => t.id === nextTab);
      setSlideDirection(nextIdx >= currentIdx ? 1 : -1);
      setActiveTab(nextTab);
    },
    [activeTab]
  );

  // Smoothly center the active tab in the horizontal nav bar on change (skip initial mount)
  useEffect(() => {
    if (!hasMountedTabEffectRef.current) {
      hasMountedTabEffectRef.current = true;
      return;
    }
    const activeButton = tabButtonRefs.current[activeTab];
    activeButton?.scrollIntoView({
      inline: 'center',
      block: 'nearest',
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  }, [activeTab, prefersReducedMotion]);

  const handleContentTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    if (e.touches.length !== 1) {
      touchStateRef.current.active = false;
      return;
    }
    const target = e.target as HTMLElement | null;
    if (target) {
      if (target.closest('input, textarea, select, [data-no-swipe="true"]')) {
        touchStateRef.current.active = false;
        return;
      }
      // Avoid hijacking gestures that start inside an inner horizontally scrollable container
      let node: HTMLElement | null = target;
      const boundary = e.currentTarget;
      while (node && node !== boundary) {
        const style = window.getComputedStyle(node);
        const isHorizontallyScrollable =
          (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
          node.scrollWidth > node.clientWidth + 2;
        if (isHorizontallyScrollable) {
          touchStateRef.current.active = false;
          return;
        }
        node = node.parentElement;
      }
    }

    const touch = e.touches[0];
    touchStateRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      lastX: touch.clientX,
      lastY: touch.clientY,
      active: true,
      cancelled: false,
    };
  };

  const handleContentTouchMove = (e: React.TouchEvent<HTMLElement>) => {
    const state = touchStateRef.current;
    if (!state.active || state.cancelled || e.touches.length !== 1) return;
    const touch = e.touches[0];
    state.lastX = touch.clientX;
    state.lastY = touch.clientY;
    const dx = state.lastX - state.startX;
    const dy = state.lastY - state.startY;
    if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 10) {
      state.cancelled = true;
    }
  };

  const handleContentTouchEnd = () => {
    const state = touchStateRef.current;
    if (!state.active) return;
    state.active = false;
    if (state.cancelled) return;

    const dx = state.lastX - state.startX;
    const dy = state.lastY - state.startY;
    if (Math.abs(dx) < 55 || Math.abs(dx) <= Math.abs(dy) * 1.5) return;

    const currentIdx = TABS.findIndex((t) => t.id === activeTab);
    if (currentIdx === -1) return;

    // RTL swipe direction: dragging right (dx > 0) reveals the next tab on the left;
    // dragging left (dx < 0) returns to the previous tab on the right.
    const nextIdx = dx > 0 ? currentIdx + 1 : currentIdx - 1;
    if (nextIdx >= 0 && nextIdx < TABS.length) {
      switchTab(TABS[nextIdx].id);
    }
  };
  const { user } = useAuth();
  const {
    cases: appCases,
    caseNotes,
    addCaseNote,
    dashboardCycle,
    researcherProfiles,
  } = useApp();
  const { toast } = useToast();

  useEffect(() => {
    const bump = () => setDraftVersion((v) => v + 1);
    window.addEventListener(RESEARCHER_DRAFT_EVENT, bump);
    window.addEventListener('storage', bump);
    return () => {
      window.removeEventListener(RESEARCHER_DRAFT_EVENT, bump);
      window.removeEventListener('storage', bump);
    };
  }, []);

  // Sync mobile browser status bar (theme-color) to #005756 while on this screen only
  useEffect(() => {
    const existing = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (existing) {
      const previousContent = existing.getAttribute('content');
      existing.setAttribute('content', '#005756');
      return () => {
        if (previousContent !== null) {
          existing.setAttribute('content', previousContent);
        } else {
          existing.removeAttribute('content');
        }
      };
    }

    const created = document.createElement('meta');
    created.setAttribute('name', 'theme-color');
    created.setAttribute('content', '#005756');
    document.head.appendChild(created);
    return () => {
      created.remove();
    };
  }, []);

  const sourceCase = useMemo(
    () => appCases.find((c) => c.id === caseData.id),
    [appCases, caseData.id]
  );

  // Resolve field researcher identity (never attribute researcher notes to Admin default session)
  const researcherName = useMemo(() => {
    const assignedName = sourceCase?.assignedResearcher?.trim();
    if (assignedName) return assignedName;

    if (user?.role === 'researcher') {
      const matchedProfile = user.researcherId
        ? researcherProfiles.find((r) => r.id === user.researcherId)?.name?.trim()
        : undefined;
      if (matchedProfile) return matchedProfile;
      if (user.name?.trim()) return user.name.trim();
    }

    const activeProfile = researcherProfiles.find((r) => r.status !== 'inactive')?.name?.trim();
    return activeProfile || user?.name?.trim() || 'الباحث الميداني';
  }, [sourceCase, user, researcherProfiles]);

  // Management "خاصة بي" notes (isPrivate: true) are strictly hidden from field researchers
  const visibleNotes = useMemo(() => {
    return caseNotes
      .filter((n) => n.caseId === caseData.id && !n.isPrivate)
      .sort((a, b) => a.timestamp - b.timestamp);
  }, [caseNotes, caseData.id]);

  const approvedAllowance = useMemo(() => {
    const cycleItem = dashboardCycle?.items.find(
      (item) => item.caseId === caseData.id && !item.isExcluded
    );
    return cycleItem?.approvedAmount ?? sourceCase?.recommendedMonthlyAmount ?? 0;
  }, [dashboardCycle, caseData.id, sourceCase]);

  const vm = useMemo(() => {
    void draftVersion;
    return buildCaseDetailViewModel(
      caseData,
      sourceCase,
      visibleNotes,
      checklistItems,
      approvedAllowance
    );
  }, [caseData, sourceCase, visibleNotes, checklistItems, approvedAllowance, draftVersion]);

  const actionLabel =
    vm.canonicalStatus === 'needs_revision'
      ? 'استكمال البيانات'
      : vm.canonicalStatus === 'draft'
        ? 'بدء البحث الميداني'
        : 'تعديل بيانات الحالة';

  const handleSendNote = (content: string) => {
    addCaseNote({
      caseId: caseData.id,
      content,
      isPrivate: false,
      category: 'followup',
      authorName: researcherName,
      authorRole: 'باحث ميداني',
    });
    toast.success('تم إرسال الملاحظة إلى فريق المراجعة');
  };

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50/70 flex flex-col justify-between">
      <div>
        <CaseDetailHeader
          vm={vm}
          hideHeader={hideHeader}
          onBack={onBack}
          onOpenTracker={() => setIsTrackerOpen(true)}
        />

        {/* Sticky 6-Tab Navigation Directly Attached Below #005756 Header */}
        <nav
          aria-label="أقسام ملف الحالة"
          className={`sticky ${hideHeader ? 'top-0' : 'top-12'} z-20 bg-white border-b border-slate-200`}
        >
          <div className="flex items-center overflow-x-auto px-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              const isNotes = tab.id === 'notes';

              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabButtonRefs.current[tab.id] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => switchTab(tab.id)}
                  className={`relative shrink-0 min-h-[44px] px-2.5 text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors cursor-pointer select-none ${
                    isActive
                      ? 'text-[#005756]'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span>{tab.label}</span>
                  {isNotes && visibleNotes.length > 0 && (
                    <span
                      className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold tabular-nums transition-colors ${
                        isActive
                          ? 'bg-[#005756] text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {visibleNotes.length}
                    </span>
                  )}
                  {isActive && (
                    <motion.span
                      layoutId="researcher-case-detail-tab-indicator"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 34 }
                      }
                      aria-hidden="true"
                      className="absolute bottom-0 inset-x-2 h-0.5 rounded-full bg-[#005756]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Alert Banners + Swipeable Directionally Animated Tab Content */}
        <main
          className="px-4 py-4 pb-24 bg-slate-50/70 touch-pan-y"
          onTouchStart={handleContentTouchStart}
          onTouchMove={handleContentTouchMove}
          onTouchEnd={handleContentTouchEnd}
        >
          <CaseDetailBanners vm={vm} />

          <motion.div
            key={activeTab}
            initial={
              prefersReducedMotion
                ? false
                : { opacity: 0, x: slideDirection === 1 ? -14 : 14 }
            }
            animate={{ opacity: 1, x: 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.18, ease: 'easeOut' }
            }
          >
            {activeTab === 'overview' && <OverviewTab overview={vm.overview} />}
            {activeTab === 'members' && <MembersTab members={vm.members} />}
            {activeTab === 'health' && <HealthTab records={vm.healthRecords} />}
            {activeTab === 'finance' && <FinanceTab finance={vm.finance} />}
            {activeTab === 'docs' && <DocsTab documents={vm.documents} />}
            {activeTab === 'notes' && (
              <NotesTab
                notes={visibleNotes}
                researcherName={researcherName}
                onSendNote={handleSendNote}
              />
            )}
          </motion.div>
        </main>
      </div>

      {/* Sticky Bottom Action Bar (Primary + Secondary Survey Tracker + Draft Hold-to-Delete) */}
      <footer className="sticky bottom-0 z-20 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3 space-y-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onAction}
            className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#005756] hover:bg-[#004746] text-white text-sm font-bold transition-transform duration-150 active:scale-[0.98] select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/30 whitespace-nowrap"
          >
            {actionLabel}
          </button>
          <button
            type="button"
            onClick={() => setIsTrackerOpen(true)}
            className="min-h-[48px] bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-150 active:scale-[0.98] select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/25 whitespace-nowrap shrink-0"
          >
            متابعة الاستمارة
          </button>
        </div>

        {caseData.status === CaseStatus.Draft && Boolean(onDeleteDraft) && (
          <button
            type="button"
            aria-label="اضغط مطوّلاً لحذف المسودة"
            onPointerDown={handleDeletePointerDown}
            onPointerUp={cancelDeleteHold}
            onPointerLeave={cancelDeleteHold}
            onPointerCancel={cancelDeleteHold}
            onKeyDown={handleDeleteKeyDown}
            onKeyUp={handleDeleteKeyUp}
            onBlur={cancelDeleteHold}
            onContextMenu={(e) => e.preventDefault()}
            className={`relative w-full min-h-[40px] overflow-hidden rounded-xl border px-3 py-1.5 text-xs font-semibold inline-flex items-center justify-center select-none touch-none transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/30 ${
              isHoldingDelete
                ? 'border-rose-200 text-rose-700'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 origin-right bg-rose-500/15 ${
                prefersReducedMotion
                  ? isHoldingDelete
                    ? 'scale-x-100'
                    : 'scale-x-0'
                  : isHoldingDelete
                    ? 'scale-x-100 transition-transform duration-[950ms] ease-linear'
                    : 'scale-x-0 transition-transform duration-150 ease-out'
              }`}
            />
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <Trash2 size={13} aria-hidden="true" />
              <span>{isHoldingDelete ? 'استمر بالضغط لحذف المسودة...' : 'حذف المسودة'}</span>
              {!isHoldingDelete && (
                <span className="text-[10px] font-normal text-slate-400">
                  (اضغط مطوّلاً)
                </span>
              )}
            </span>
          </button>
        )}
      </footer>

      <CaseSurveyTrackerSheet
        isOpen={isTrackerOpen}
        caseData={caseData}
        sourceCase={sourceCase}
        draftVersion={draftVersion}
        headName={vm.headName}
        caseNo={vm.caseNo}
        onSelectStep={(stepIdx) => {
          if (onOpenStep) onOpenStep(stepIdx);
          else onAction();
        }}
        onClose={() => setIsTrackerOpen(false)}
      />
    </div>
  );
}
