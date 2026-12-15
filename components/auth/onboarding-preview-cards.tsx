'use client';

import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Check, CheckCircle2, Clock, FileCheck2, FileText, SkipForward } from 'lucide-react';

/**
 * الكارت المصغّر 1: استمارة ذكية بتمشي معاك في الزيارة
 */
export function SmartSurveyPreviewCard() {
  const reduced = useReducedMotion();

  return (
    <div
      dir="rtl"
      aria-hidden="true"
      className="w-full max-w-[300px] mx-auto rounded-2xl bg-white border border-slate-200/90 p-4 text-right space-y-3 shadow-[0_6px_24px_-16px_rgba(15,23,42,0.12)]"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-slate-500">القسم الصحي</span>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#005756] text-white text-[10px] font-semibold">
          <Check size={10} />
          <span>مكتمل</span>
        </span>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-bold text-slate-900 leading-snug">
          هل يوجد مرض مزمن لدى أحد أفراد الأسرة؟
        </p>

        <div className="grid grid-cols-2 gap-2">
          <div className="h-8 rounded-xl bg-[#005756] text-white text-xs font-semibold flex items-center justify-center gap-1.5">
            <Check size={12} />
            <span>نعم</span>
          </div>
          <div className="h-8 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-500 text-xs font-medium flex items-center justify-center">
            <span>لا يوجد</span>
          </div>
        </div>
      </div>

      <motion.div
        initial={reduced ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={reduced ? { duration: 0 } : { duration: 0.35, delay: 0.15, ease: 'easeOut' }}
        className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5 space-y-1.5"
      >
        <span className="block text-[10px] font-semibold text-[#005756]">
          سؤال إضافي مفتوح تلقائياً
        </span>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-slate-700">
            التكلفة الشهرية للعلاج
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200/90 text-[10px] font-medium text-slate-600">
            <SkipForward size={10} className="text-slate-400" />
            <span>تخطي مؤقتاً</span>
          </span>
        </div>
      </motion.div>
    </div>
  );
}

/**
 * الكارت المصغّر 2: شغلك محفوظ ونواقصك قدام عينك
 */
export function DraftTrackingPreviewCard() {
  const reduced = useReducedMotion();

  return (
    <div
      dir="rtl"
      aria-hidden="true"
      className="w-full max-w-[300px] mx-auto rounded-2xl bg-white border border-slate-200/90 p-4 text-right space-y-3 shadow-[0_6px_24px_-16px_rgba(15,23,42,0.12)]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="block text-[10px] font-medium text-slate-400 tabular-nums">
            EHS-106
          </span>
          <p className="text-xs font-bold text-slate-900 truncate mt-0.5">
            أسرة الحاجة سعاد محمود
          </p>
        </div>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/80 text-slate-700 text-[10px] font-semibold shrink-0">
          <Clock size={10} className="text-[#005756]" />
          <span>مسودة محفوظة</span>
        </span>
      </div>

      <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2 flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-slate-800">
          متابعة الاستمارة
        </span>
        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#005756]/10 text-[#005756] text-[10px] font-bold">
          متبقي 3 بنود ناقصة
        </span>
      </div>

      <div className="space-y-1.5">
        {[
          'صورة بطاقة الرقم القومي',
          'إيصال الإيجار الشهري',
        ].map((item, idx) => (
          <motion.div
            key={item}
            initial={reduced ? false : { opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={
              reduced
                ? { duration: 0 }
                : { duration: 0.3, delay: 0.14 + idx * 0.1, ease: 'easeOut' }
            }
            className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border border-slate-200/75 bg-white"
          >
            <span className="flex items-center gap-2 text-[11px] font-medium text-slate-700">
              <FileText size={12} className="text-slate-400 shrink-0" />
              <span>{item}</span>
            </span>
            <span className="text-[10px] font-semibold text-[#005756]">استكمال</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/**
 * الكارت المصغّر 3: متابعة واضحة لحد اعتماد الحالة
 */
export function CompletionStatusPreviewCard() {
  const reduced = useReducedMotion();
  const radius = 26;
  const circumference = 2 * Math.PI * radius;

  return (
    <div
      dir="rtl"
      aria-hidden="true"
      className="w-full max-w-[300px] mx-auto rounded-2xl bg-white border border-slate-200/90 p-4 text-right space-y-3.5 shadow-[0_6px_24px_-16px_rgba(15,23,42,0.12)]"
    >
      <div className="flex items-center gap-3.5">
        <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
          <svg
            viewBox="0 0 64 64"
            className="w-16 h-16 -rotate-90"
          >
            <circle
              cx="32"
              cy="32"
              r={radius}
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="5"
            />
            <motion.circle
              cx="32"
              cy="32"
              r={radius}
              fill="none"
              stroke="#005756"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={
                reduced
                  ? { strokeDashoffset: 0 }
                  : { strokeDashoffset: circumference * 0.72 }
              }
              animate={{ strokeDashoffset: 0 }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { duration: 0.85, delay: 0.12, ease: 'easeOut' }
              }
            />
          </svg>
          <span className="absolute text-xs font-bold text-[#005756] tabular-nums">
            100%
          </span>
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <span className="block text-[11px] font-medium text-slate-500">
            اكتمال الملف 100%
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#005756]/10 text-[#005756] text-[11px] font-bold">
            <CheckCircle2 size={12} className="shrink-0" />
            <span>تم الإرسال للمراجعة</span>
          </span>
        </div>
      </div>

      <motion.div
        initial={reduced ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={reduced ? { duration: 0 } : { duration: 0.35, delay: 0.25, ease: 'easeOut' }}
        className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2.5 flex items-center gap-2.5"
      >
        <FileCheck2 size={15} className="text-[#005756] shrink-0" />
        <div className="min-w-0">
          <span className="block text-[11px] font-semibold text-slate-800">
            حالة الملف: بانتظار المراجعة
          </span>
          <span className="block text-[10px] text-slate-500 mt-0.5">
            تظهر هنا أي ملاحظات من فريق الإدارة فور إضافتها
          </span>
        </div>
      </motion.div>
    </div>
  );
}
