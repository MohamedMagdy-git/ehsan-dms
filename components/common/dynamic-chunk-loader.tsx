'use client';

import React from 'react';

function BrandSpinner({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const dimensions = size === 'sm' ? 'w-6 h-6 border-2' : 'w-8 h-8 border-[2.5px]';
  return (
    <span
      aria-hidden="true"
      className={`${dimensions} rounded-full border-[#005756]/20 border-t-[#005756] animate-spin motion-reduce:animate-none`}
    />
  );
}

/**
 * مؤشر تحميل بسيط بهوية المنظومة للتبويبات الفرعية أثناء تحميل الحزمة فعلياً
 */
export function SectionChunkLoader() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="جاري التحميل"
      className="min-h-[45vh] flex items-center justify-center py-12"
    >
      <BrandSpinner size="md" />
    </div>
  );
}

/**
 * مؤشر تحميل بسيط بهوية المنظومة للنوافذ المنبثقة أثناء تحميل الحزمة فعلياً
 */
export function ModalChunkLoader() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="جاري فتح النافذة"
      className="fixed inset-0 z-[70] bg-slate-950/25 backdrop-blur-[1px] flex items-center justify-center p-4"
    >
      <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center justify-center">
        <BrandSpinner size="sm" />
      </div>
    </div>
  );
}

/**
 * مؤشر تحميل هادئ للأجزاء الداخلية (مثل الرسوم البيانية) دون استخدام Skeleton
 */
export function InlinePanelLoader() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="جاري تحميل البيانات"
      className="min-h-[240px] bg-white rounded-xl border border-slate-200/80 flex items-center justify-center"
    >
      <BrandSpinner size="md" />
    </div>
  );
}
