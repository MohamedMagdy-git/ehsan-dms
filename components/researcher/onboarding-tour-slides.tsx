'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  Check,
  CheckCircle2,
  Clock,
  MessageSquareText,
  Send,
} from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { CASE_STATUS_META, type CanonicalCaseStatus } from '@/lib/case-status';

const EASE_CURVE = 'ease-[cubic-bezier(0.22,1,0.36,1)]';

function useChoreographedSequence(stepDelaysMs: readonly number[], cycleMs: number): number {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const [cycle, setCycle] = useState(0);
  const delaysKey = stepDelaysMs.join(',');

  useEffect(() => {
    const timers: number[] = [];

    if (reduced) {
      timers.push(
        window.setTimeout(() => {
          setStep(stepDelaysMs.length);
        }, 0)
      );
      return () => {
        timers.forEach((id) => window.clearTimeout(id));
      };
    }

    timers.push(
      window.setTimeout(() => {
        setStep(0);
      }, 0)
    );

    stepDelaysMs.forEach((delay, idx) => {
      timers.push(
        window.setTimeout(() => {
          setStep(idx + 1);
        }, delay)
      );
    });

    timers.push(
      window.setTimeout(() => {
        setCycle((prev) => prev + 1);
      }, cycleMs)
    );

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cycle, cycleMs, delaysKey, reduced]);

  return reduced ? stepDelaysMs.length : step;
}

/**
 * الشريحة 1: الاستمارة الذكية
 */
export function SmartSurveySlideCard() {
  // 0: idle, 1: tapping 'نعم', 2: 'نعم' active, 3: sub-question expands, 4: 'مكتمل' badge appears
  const step = useChoreographedSequence([750, 1000, 1550, 2500], 6600);
  const isPressingYes = step === 1;
  const isYesSelected = step >= 1;
  const isSubExpanded = step >= 3;
  const isCompletedVisible = step >= 4;

  return (
    <div
      dir="rtl"
      aria-hidden="true"
      className="w-full max-w-[300px] mx-auto bg-white border border-slate-200/80 rounded-xl shadow-xs p-3.5 text-right space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2 min-h-[22px]">
        <span className="text-[11px] font-semibold text-slate-500">القسم الصحي</span>
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#005756]/10 text-[#005756] text-[10px] font-bold transition-all duration-500 ${EASE_CURVE} motion-reduce:transition-none ${
            isCompletedVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
          }`}
        >
          <Check size={10} strokeWidth={2.6} />
          <span>مكتمل</span>
        </span>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-bold text-slate-900 leading-snug">
          هل يوجد مرض مزمن لدى أحد أفراد الأسرة؟
        </p>

        <div className="grid grid-cols-2 gap-2">
          <div
            className={`h-8 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all duration-300 ${EASE_CURVE} motion-reduce:transition-none ${
              isYesSelected
                ? 'bg-[#005756] border-[#005756] text-white'
                : 'bg-slate-50 border-slate-200/80 text-slate-600'
            } ${isPressingYes ? 'scale-95' : 'scale-100'}`}
          >
            <Check
              size={12}
              className={`transition-all duration-300 motion-reduce:transition-none ${
                isYesSelected ? 'opacity-100 scale-100' : 'opacity-0 scale-75 w-0'
              }`}
            />
            <span>نعم</span>
          </div>

          <div className="h-8 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-500 text-xs font-medium flex items-center justify-center">
            <span>لا يوجد</span>
          </div>
        </div>
      </div>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-500 ${EASE_CURVE} motion-reduce:transition-none ${
          isSubExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="pt-0.5">
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="block text-[10px] font-semibold text-[#005756]">
                  سؤال إضافي
                </span>
                <span className="block text-[11px] font-semibold text-slate-700 truncate mt-0.5">
                  التكلفة الشهرية للعلاج
                </span>
              </div>
              <span className="text-xs font-medium text-slate-500 shrink-0 whitespace-nowrap">
                تخطي مؤقتاً
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * الشريحة 2: العمل بدون إنترنت والمسودات
 */
export function OfflineDraftSlideCard() {
  // 0: initial 0%, 1: fill to 65%, 2: 'بانتظار المزامنة', 3: 'تم الإرسال'
  const step = useChoreographedSequence([650, 1700, 3450], 7400);
  const progress = step >= 1 ? 65 : 0;
  const isWaitingSync = step === 2;
  const isSent = step >= 3;

  return (
    <div
      dir="rtl"
      aria-hidden="true"
      className="w-full max-w-[300px] mx-auto bg-white border border-slate-200/80 rounded-xl shadow-xs p-3.5 text-right space-y-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-bold text-slate-900 truncate">
            أسرة الحاجة سعاد محمود
          </p>
          <span className="block text-[10px] font-medium text-slate-500 tabular-nums mt-0.5">
            EHS-106 · المنصورة
          </span>
        </div>

        <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium bg-slate-100 text-slate-600 shrink-0 tabular-nums whitespace-nowrap">
          <span>متوسطة</span>
          <span className="opacity-50">·</span>
          <span>3</span>
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div
            className={`h-full rounded-full bg-[#005756] transition-[width] duration-1000 ${EASE_CURVE} motion-reduce:transition-none`}
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="text-[11px] font-bold text-slate-700 tabular-nums shrink-0">
          {progress}%
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 pt-0.5 min-h-[26px]">
        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100/80 text-slate-500 text-[10px] font-semibold">
          مسودة
        </span>

        <div className="relative h-6 flex items-center justify-end">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200/80 text-slate-600 text-[10px] font-semibold transition-all duration-500 ${EASE_CURVE} motion-reduce:transition-none ${
              isWaitingSync
                ? 'opacity-100 translate-y-0 scale-100'
                : 'opacity-0 -translate-y-1 scale-95 pointer-events-none'
            }`}
          >
            <Clock size={10} className="text-slate-500" />
            <span>بانتظار المزامنة</span>
          </span>

          <span
            className={`absolute left-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#005756]/10 border border-[#005756]/15 text-[#005756] text-[10px] font-semibold whitespace-nowrap transition-all duration-500 ${EASE_CURVE} motion-reduce:transition-none ${
              isSent
                ? 'opacity-100 translate-y-0 scale-100'
                : 'opacity-0 translate-y-1 scale-95 pointer-events-none'
            }`}
          >
            <CheckCircle2 size={11} className="text-[#005756] shrink-0" />
            <span>تم الإرسال</span>
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * الشريحة 3: المتابعة وملاحظات الإدارة
 */
export function FollowUpNotesSlideCard() {
  // 0: قيد المراجعة (calm initial case state)
  // 1: استكمال البيانات + ملاحظة الإدارة تظهر
  // 2: الباحث يكتب الرد وتنشّط أيقونة الإرسال
  // 3: ضغطة خفيفة على زر الإرسال
  // 4: ظهور الرد في المحادثة وعودة الحالة إلى «قيد المراجعة»
  // 5: اعتماد الملف «معتمدة» بعد مراجعة الرد
  const step = useChoreographedSequence([900, 2200, 2950, 3200, 4700], 8200);

  const activeStatus: CanonicalCaseStatus =
    step === 0
      ? 'pending_review'
      : step <= 3
        ? 'needs_revision'
        : step === 4
          ? 'pending_review'
          : 'approved';

  const statusOrder: ReadonlyArray<CanonicalCaseStatus> = [
    'pending_review',
    'needs_revision',
    'approved',
  ];

  const adminNoteVisible = step >= 1;
  const isDraftingReply = step === 2 || step === 3;
  const isPressingSend = step === 3;
  const replySent = step >= 4;

  return (
    <div
      dir="rtl"
      aria-hidden="true"
      className="w-full max-w-[300px] mx-auto bg-white border border-slate-200/80 rounded-xl shadow-xs p-3.5 text-right space-y-2.5"
    >
      {/* Mini Case Header (inspired by real CaseCard & CaseDetailHeader) */}
      <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
        <div className="min-w-0">
          <p className="text-xs font-bold text-slate-900 truncate">
            أسرة الحاج محمود سعيد
          </p>
          <span className="block text-[10px] font-medium text-slate-500 tabular-nums mt-0.5">
            EHS-108 · المنصورة
          </span>
        </div>

        {/* Single Cross-Fading Semantic Status Pill from lib/case-status.ts */}
        <div className="relative h-6 min-w-[100px] shrink-0 flex items-center justify-end">
          {statusOrder.map((statusId) => {
            const meta = CASE_STATUS_META[statusId];
            const isCurrent = activeStatus === statusId;
            return (
              <span
                key={statusId}
                className={`absolute left-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold whitespace-nowrap transition-all duration-500 ${EASE_CURVE} motion-reduce:transition-none ${meta.colorClassName} ${
                  isCurrent
                    ? 'opacity-100 scale-100 translate-y-0'
                    : 'opacity-0 scale-95 translate-y-0.5 pointer-events-none'
                }`}
              >
                {statusId === 'approved' && (
                  <CheckCircle2 size={10} strokeWidth={2.4} className="shrink-0" />
                )}
                <span>{meta.label}</span>
              </span>
            );
          })}
        </div>
      </div>

      {/* Calm Notes Thread (inspired by real NotesTab without nested borders) */}
      <div
        className={`grid transition-[grid-template-rows,opacity] duration-500 ${EASE_CURVE} motion-reduce:transition-none ${
          adminNoteVisible ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="space-y-2 pb-0.5">
            {/* Admin Note */}
            <div className="rounded-xl bg-slate-50 px-2.5 py-2 space-y-1">
              <div className="flex items-center gap-1.5">
                <MessageSquareText size={10} className="text-[#005756] shrink-0" />
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-[#005756]/10 text-[#005756] text-[9px] font-semibold leading-none">
                  مدير المنظومة
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-700 leading-snug">
                يرجى رفع صورة البطاقة واضحة
              </p>
            </div>

            {/* Researcher Reply */}
            <div
              className={`grid transition-[grid-template-rows,opacity] duration-500 ${EASE_CURVE} motion-reduce:transition-none ${
                replySent ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden">
                <div className="rounded-xl bg-[#005756]/[0.06] px-2.5 py-2 space-y-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-white/90 text-slate-600 text-[9px] font-semibold leading-none">
                      باحث ميداني
                    </span>
                    <Check size={10} strokeWidth={2.5} className="text-[#005756] shrink-0" />
                  </div>
                  <p className="text-[11px] font-medium text-slate-800 leading-snug">
                    تم رفع الصورة الجديدة
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Minimal Calm Reply Composer */}
      <div className="flex items-center justify-between gap-2 h-9 rounded-xl bg-slate-50/90 px-2.5">
        <span
          className={`text-[10px] truncate transition-colors duration-300 ${EASE_CURVE} motion-reduce:transition-none ${
            isDraftingReply ? 'text-slate-800 font-medium' : 'text-slate-400'
          }`}
        >
          {isDraftingReply ? 'تم رفع الصورة الجديدة' : 'اكتب ملاحظة أو رداً...'}
        </span>

        <span
          className={`w-6 h-6 rounded-lg inline-flex items-center justify-center shrink-0 transition-all duration-300 ${EASE_CURVE} motion-reduce:transition-none ${
            isDraftingReply
              ? 'bg-[#005756] text-white'
              : 'bg-slate-200/70 text-slate-400'
          } ${isPressingSend ? 'scale-90' : 'scale-100'}`}
        >
          <Send size={10} />
        </span>
      </div>
    </div>
  );
}

/**
 * الشريحة 4: التسليم (الجديدة)
 */
export function DeliverySlideCard() {
  // 0: idle button, 1: pressing button, 2: confirmed 'تم التسليم'
  const step = useChoreographedSequence([1150, 1550], 6200);
  const isPressing = step === 1;
  const isDelivered = step >= 2;

  const todayLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('ar-EG', {
        day: 'numeric',
        month: 'short',
      }).format(new Date());
    } catch {
      return 'اليوم';
    }
  }, []);

  return (
    <div
      dir="rtl"
      aria-hidden="true"
      className="w-full max-w-[300px] mx-auto bg-white border border-slate-200/80 rounded-xl shadow-xs p-3.5 text-right space-y-2.5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-bold text-slate-900 truncate">
            أسرة الأستاذ محمود حسن
          </p>
          <span className="block text-[10px] font-medium text-slate-500 tabular-nums mt-0.5">
            EHS-104 · حي الجامعة
          </span>
        </div>
        <span className="text-xs font-bold text-[#005756] tabular-nums shrink-0">
          1,500 ج.م
        </span>
      </div>

      <div>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100/90 text-slate-600 text-[10px] font-medium">
          <Banknote size={11} className="text-slate-400" />
          <span>تسليم نقدي</span>
        </span>
      </div>

      <div className="pt-2 border-t border-slate-100">
        <div className="relative h-8">
          <div
            className={`absolute inset-0 rounded-lg bg-[#005756] text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all duration-500 ${EASE_CURVE} motion-reduce:transition-none ${
              isDelivered
                ? 'opacity-0 scale-95 pointer-events-none'
                : isPressing
                  ? 'opacity-100 scale-[0.96] bg-[#004746]'
                  : 'opacity-100 scale-100'
            }`}
          >
            <Check size={13} strokeWidth={2.4} />
            <span>تأكيد التسليم</span>
          </div>

          <div
            className={`absolute inset-0 rounded-lg bg-[#005756]/10 text-[#005756] text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all duration-500 ${EASE_CURVE} motion-reduce:transition-none ${
              isDelivered
                ? 'opacity-100 scale-100'
                : 'opacity-0 scale-95 pointer-events-none'
            }`}
          >
            <CheckCircle2 size={13} strokeWidth={2.3} />
            <span suppressHydrationWarning>تم التسليم · {todayLabel}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
