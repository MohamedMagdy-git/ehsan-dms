'use client';

import React from 'react';
import { BookOpen, Scale, X } from 'lucide-react';

interface ResearchReminderBannerProps {
  onDismiss: () => void;
}

export function ResearchReminderBanner({ onDismiss }: ResearchReminderBannerProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl px-6 py-4 shadow-none space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <BookOpen size={16} className="text-[var(--brand-primary)] shrink-0" />
          <span className="font-semibold text-slate-800 text-xs sm:text-sm">
            تذكرة الباحث الميداني
          </span>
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
          <span>
            المعاينة الميدانية الواقعية وفحص المستندات بتجرد يحمي حقوق الأسر الأشد احتياجاً ويضمن وصول الدعم لمستحقيه.
          </span>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-slate-600 transition-colors shrink-0 cursor-pointer"
          title="إخفاء التذكرة"
          aria-label="إخفاء تذكرة الباحث الميداني"
        >
          <span>إخفاء</span>
          <X size={13} />
        </button>
      </div>
    </div>
  );
}
