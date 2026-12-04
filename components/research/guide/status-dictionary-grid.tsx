'use client';

import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { CASE_STATUS_META, CanonicalCaseStatus } from '@/lib/case-status';

type StatusFilterCategory = 'all' | 'researcher_action' | 'admin_flow';

interface StatusDictionaryItem {
  id: CanonicalCaseStatus;
  category: 'researcher_action' | 'admin_flow';
  ownerLabel: string;
  meaning: string;
  actionRequired: string;
  ctaLabel: string;
  targetSection: string;
}

interface StatusDictionaryGridProps {
  isResearcherPOV: boolean;
  onNavigateSection: (sectionId: string) => void;
  onOpenSurvey: () => void;
}

const STATUS_ITEMS: StatusDictionaryItem[] = [
  {
    id: 'draft',
    category: 'researcher_action',
    ownerLabel: 'مسؤولية الباحث',
    meaning:
      'حالة جديدة مسندة إليك؛ وعند بدء تعبئة الاستمارة تُحفظ إجاباتك تلقائياً كمسودة على جهازك وتُستعاد فور فتح الاستمارة مجدداً.',
    actionRequired:
      'زيارة الأسرة، استكمال أسئلة الاستمارة، ثم إرسال التقرير للمراجعة.',
    ctaLabel: 'بدء أو استكمال البحث',
    targetSection: 'research',
  },
  {
    id: 'pending_review',
    category: 'admin_flow',
    ownerLabel: 'لدى مدير المنظومة',
    meaning:
      'وصل تقريرك بنجاح وهو الآن قيد المراجعة لدى مدير المنظومة، وتظهر الحالة داخل تبويب «سجل الزيارات».',
    actionRequired:
      'لا يلزمك أي إجراء حالياً؛ سيتحدث وضع الحالة تلقائياً بعد قرار الإدارة.',
    ctaLabel: 'متابعة حالاتي المرسلة',
    targetSection: 'research',
  },
  {
    id: 'needs_revision',
    category: 'researcher_action',
    ownerLabel: 'أولوية عاجلة للباحث',
    meaning:
      'راجع مدير المنظومة التقرير وطلب استكمال بيانات محددة أو إرفاق مستند ناقص.',
    actionRequired:
      'افتح بطاقة الحالة واقرأ ملاحظة المدير، عدّل المطلوب، وأعد إرسال التقرير.',
    ctaLabel: 'عرض الحالات التي تحتاج استكمال',
    targetSection: 'research',
  },
  {
    id: 'approved',
    category: 'researcher_action',
    ownerLabel: 'عهدة تسليم ميداني',
    meaning:
      'تم اعتماد الأسرة، وبعد اعتماد مدير المنظومة لميزانية الشهر ينزل مبلغ الدعم الشهري الخاص بها في كشف عهدتك.',
    actionRequired:
      'افتح صفحة «كشف عهدتي للتسليم» لصرف المبلغ للأسرة وتوثيق الاستلام.',
    ctaLabel: 'فتح كشف عهدتي للتسليم',
    targetSection: 'my-custody',
  },
  {
    id: 'needs_update',
    category: 'researcher_action',
    ownerLabel: 'متابعة ميدانية مطلوبة',
    meaning:
      'أسرة معتمدة مر على آخر زيارة ميدانية لها مدة التحديث الدوري (180 يوم) وتحتاج لتحديث بياناتها للتأكد من استمرار استحقاقها.',
    actionRequired:
      'حدد موعداً لزيارة الأسرة وحدّث بيانات الاستمارة حسب وضعها الحالي.',
    ctaLabel: 'عرض حالات تحديث البيانات',
    targetSection: 'research',
  },
  {
    id: 'deleted',
    category: 'admin_flow',
    ownerLabel: 'أرشيف النظام',
    meaning:
      'ملف محذوف أو مستبعد نهائياً من قوائم الصرف النشطة مع الاحتفاظ بسجله التاريخي في الأرشيف.',
    actionRequired:
      'لا يوجد أي إجراء ميداني مطلوب على هذا الملف.',
    ctaLabel: 'عرض سجل الزيارات',
    targetSection: 'research',
  },
];

export function StatusDictionaryGrid({
  isResearcherPOV,
  onNavigateSection,
  onOpenSurvey,
}: StatusDictionaryGridProps) {
  const [filter, setFilter] = useState<StatusFilterCategory>('all');

  const visibleItems =
    filter === 'all'
      ? STATUS_ITEMS
      : STATUS_ITEMS.filter((item) => item.category === filter);

  const handleAction = (target: string) => {
    if (target === 'survey') {
      onOpenSurvey();
      return;
    }
    if (target === 'my-custody' && !isResearcherPOV) {
      onNavigateSection('allocation');
      return;
    }
    onNavigateSection(target);
  };

  return (
    <section aria-labelledby="status-dict-heading" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3
            id="status-dict-heading"
            className="text-base sm:text-lg font-bold text-slate-900"
          >
            دليل الشارات وحالات الملفات
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            تفسير مبسط لكل حالة تظهر أمام ملف الأسرة والإجراء الميداني المطلوب منك
          </p>
        </div>

        {/* Interactive Filter Segmented Control */}
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/70 self-start sm:self-auto">
          {[
            { id: 'all', label: 'جميع الحالات' },
            { id: 'researcher_action', label: 'تتطلب تدخلك' },
            { id: 'admin_flow', label: 'بانتظار الإدارة / الأرشيف' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as StatusFilterCategory)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white text-[var(--brand-primary)] font-semibold shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {visibleItems.map((item) => {
          const statusMeta = CASE_STATUS_META[item.id];
          return (
            <article
              key={item.id}
              className="bg-white border border-slate-200/90 rounded-2xl p-5 flex flex-col justify-between gap-3 hover:border-slate-300 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className={statusMeta.badgeClassName}>
                    {statusMeta.label}
                  </span>
                  <span className="text-xs text-slate-500 font-medium">
                    {item.ownerLabel}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  <strong className="text-slate-800 font-semibold">
                    المعنى:{' '}
                  </strong>
                  {item.meaning}
                </p>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  <strong className="text-[var(--brand-primary)] font-semibold">
                    المطلوب منك:{' '}
                  </strong>
                  {item.actionRequired}
                </p>
              </div>

              <div className="pt-2.5 border-t border-slate-100 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => handleAction(item.targetSection)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-primary)] hover:text-[var(--brand-primary-hover)] py-1 px-2 -mx-2 rounded-lg hover:bg-teal-50/50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{item.ctaLabel}</span>
                  <ArrowLeft size={13} className="shrink-0" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
