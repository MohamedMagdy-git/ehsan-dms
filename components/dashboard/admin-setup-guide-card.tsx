'use client';

import React, { useSyncExternalStore } from 'react';
import { Check, ChevronLeft, X } from 'lucide-react';
import type { BeneficiaryCase, Donation, MonthlyAllocation, ResearcherProfile } from '@/types';
import { normalizeCaseStatus } from '@/lib/case-status';

export const ADMIN_SETUP_GUIDE_DISMISSED_KEY = 'ehsan_admin_setup_guide_dismissed_v1';
const DISMISS_CHANGE_EVENT = 'ehsan-admin-setup-guide-change';

function subscribeDismissState(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => callback();
  window.addEventListener('storage', handler);
  window.addEventListener(DISMISS_CHANGE_EVENT, handler);
  return () => {
    window.removeEventListener('storage', handler);
    window.removeEventListener(DISMISS_CHANGE_EVENT, handler);
  };
}

function getDismissClientSnapshot(): boolean {
  try {
    return window.localStorage.getItem(ADMIN_SETUP_GUIDE_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

function getDismissServerSnapshot(): boolean {
  return true;
}

interface AdminSetupGuideCardProps {
  researcherProfiles: ResearcherProfile[];
  cases: BeneficiaryCase[];
  donations: Donation[];
  allocations: Record<string, MonthlyAllocation>;
  onOpenResearchers: () => void;
  onOpenNewCase: () => void;
  onReviewPendingCases: () => void;
  onOpenNewDonation: () => void;
  onOpenAllocation: () => void;
}

interface SetupStepItem {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  actionLabel: string;
  onAction: () => void;
}

export function AdminSetupGuideCard({
  researcherProfiles,
  cases,
  donations,
  allocations,
  onOpenResearchers,
  onOpenNewCase,
  onReviewPendingCases,
  onOpenNewDonation,
  onOpenAllocation,
}: AdminSetupGuideCardProps) {
  const isDismissed = useSyncExternalStore(
    subscribeDismissState,
    getDismissClientSnapshot,
    getDismissServerSnapshot
  );

  const hasActiveResearcher = researcherProfiles.some((r) => r.status !== 'inactive');
  const hasApprovedCase = cases.some(
    (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'approved'
  );
  const pendingReviewCount = cases.filter((c) => {
    const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
    return canonical === 'pending_review' || canonical === 'needs_revision';
  }).length;
  const hasReceivedDonation = donations.some((d) => d.status === 'received');
  const hasApprovedAllocation = Object.values(allocations).some(
    (a) => a.status === 'approved' || a.status === 'closed'
  );

  const steps: SetupStepItem[] = [
    {
      id: 'researcher',
      title: 'إضافة باحث ميداني',
      description: 'لتسجيل الأسر وإجراء الزيارات',
      completed: hasActiveResearcher,
      actionLabel: 'إضافة باحث',
      onAction: onOpenResearchers,
    },
    {
      id: 'case',
      title: 'اعتماد أول حالة',
      description:
        pendingReviewCount > 0
          ? 'مراجعة الحالات المرفوعة واعتمادها'
          : 'تأهيل أول أسرة في سجل الحالات',
      completed: hasApprovedCase,
      actionLabel: pendingReviewCount > 0 ? 'مراجعة الحالات' : 'تسجيل حالة',
      onAction: pendingReviewCount > 0 ? onReviewPendingCases : onOpenNewCase,
    },
    {
      id: 'donation',
      title: 'تسجيل أول تبرع',
      description: 'لتكوين رصيد متاح بالخزينة',
      completed: hasReceivedDonation,
      actionLabel: 'إضافة تبرع',
      onAction: onOpenNewDonation,
    },
    {
      id: 'allocation',
      title: 'اعتماد أول دورة صرف',
      description: 'توزيع الميزانية وإصدار كشف الصرف',
      completed: hasApprovedAllocation,
      actionLabel: 'فتح التوزيع',
      onAction: onOpenAllocation,
    },
  ];

  const completedCount = steps.filter((step) => step.completed).length;
  const allCompleted = completedCount === steps.length;
  const nextStepIndex = steps.findIndex((step) => !step.completed);

  if (isDismissed || allCompleted) {
    return null;
  }

  const handleDismiss = () => {
    try {
      window.localStorage.setItem(ADMIN_SETUP_GUIDE_DISMISSED_KEY, '1');
      window.dispatchEvent(new Event(DISMISS_CHANGE_EVENT));
    } catch {
      // Ignore storage errors in restricted environments
    }
  };

  const progressPercent = Math.round((completedCount / steps.length) * 100);

  return (
    <section
      aria-label="خطوات البداية"
      className="bg-white rounded-xl border border-slate-200/80 shadow-none overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">خطوات البداية</h3>
            <span className="text-slate-300 text-xs" aria-hidden="true">
              ·
            </span>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {completedCount} من {steps.length} مكتمل
            </span>
          </div>

          <div className="h-1 w-full max-w-xs bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#005756] rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="إخفاء خطوات البداية"
          title="إخفاء"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/30"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, index) => {
          const isNextStep = index === nextStepIndex;
          const borderClasses = [
            index < steps.length - 1 ? 'border-b lg:border-b-0' : '',
            index < 2 ? 'sm:border-b lg:border-b-0' : 'sm:border-b-0',
            index % 2 === 0 ? 'sm:border-l' : 'sm:border-l-0',
            index < steps.length - 1 ? 'lg:border-l' : 'lg:border-l-0',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <div
              key={step.id}
              className={`p-4 flex flex-col justify-between gap-3.5 border-slate-100 ${borderClasses} ${
                isNextStep ? 'bg-slate-50/60' : 'bg-white'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold tabular-nums shrink-0 ${
                      step.completed
                        ? 'bg-[#005756]/10 text-[#005756]'
                        : isNextStep
                          ? 'bg-[#005756] text-white'
                          : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {step.completed ? <Check size={13} strokeWidth={2.5} aria-hidden="true" /> : index + 1}
                  </span>

                  {step.completed && (
                    <span className="text-[11px] font-semibold text-[#005756]">مكتمل</span>
                  )}
                </div>

                <div>
                  <h4
                    className={`text-xs font-bold tracking-tight ${
                      step.completed ? 'text-slate-400 line-through' : 'text-slate-900'
                    }`}
                  >
                    {step.title}
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>

              {!step.completed && (
                <button
                  type="button"
                  onClick={step.onAction}
                  className={`w-full min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005756]/30 ${
                    isNextStep
                      ? 'bg-[#005756] hover:bg-[#004746] text-white'
                      : 'bg-white border border-slate-200/80 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <span>{step.actionLabel}</span>
                  <ChevronLeft size={13} aria-hidden="true" className="shrink-0" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
