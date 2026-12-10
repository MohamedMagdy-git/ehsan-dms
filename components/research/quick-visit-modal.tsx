'use client';

import React from 'react';
import { Camera, X } from 'lucide-react';
import { BeneficiaryCase } from '@/types';
import { CustomSelect } from '@/components/ui/custom-select';
import { ModalPortal } from '@/components/ui/modal-portal';

interface QuickVisitModalProps {
  isOpen: boolean;
  cases: BeneficiaryCase[];
  selectedCaseId: string;
  onSelectCaseId: (id: string) => void;
  visitDate: string;
  onChangeVisitDate: (val: string) => void;
  isResearcherPOV: boolean;
  researcherDisplayName: string;
  researcherName: string;
  onChangeResearcherName: (val: string) => void;
  observations: string;
  onChangeObservations: (val: string) => void;
  recommendedChanges: string;
  onChangeRecommendedChanges: (val: string) => void;
  updateIntervalDays: number;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function QuickVisitModal({
  isOpen,
  cases,
  selectedCaseId,
  onSelectCaseId,
  visitDate,
  onChangeVisitDate,
  isResearcherPOV,
  researcherDisplayName,
  researcherName,
  onChangeResearcherName,
  observations,
  onChangeObservations,
  recommendedChanges,
  onChangeRecommendedChanges,
  updateIntervalDays,
  onClose,
  onSubmit,
}: QuickVisitModalProps) {
  if (!isOpen) return null;

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200/80">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-800 text-lg">تسجيل زيارة سريعة</h3>
            <p className="text-xs text-slate-500 mt-1">تحديث بيانات الأسرة ومعاد المتابعة الجاي</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
            aria-label="إغلاق النافذة"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-6 overflow-y-auto space-y-4 text-xs">
          <div className="space-y-1">
            <label className="text-slate-700 font-semibold">اختار الحالة *</label>
            <CustomSelect
              value={selectedCaseId}
              onChange={onSelectCaseId}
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
                onChange={(e) => onChangeVisitDate(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg tabular-nums text-xs text-slate-800 focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-slate-700 font-semibold">اسم الباحث *</label>
              {isResearcherPOV ? (
                <div className="w-full p-2.5 bg-slate-50 border border-slate-200/80 rounded-lg text-xs text-slate-800 font-semibold flex items-center justify-between gap-2">
                  <span className="truncate">{researcherDisplayName}</span>
                  <span className="text-[10px] font-medium text-slate-500 shrink-0">تلقائي</span>
                </div>
              ) : (
                <input
                  type="text"
                  required
                  value={researcherName}
                  onChange={(e) => onChangeResearcherName(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]"
                />
              )}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-slate-700 font-semibold">ملخص المعاينة وظروف المعيشة *</label>
            <textarea
              required
              rows={3}
              value={observations}
              onChange={(e) => onChangeObservations(e.target.value)}
              placeholder="اوصف حالة السكن، شغل الأسرة باليومية، ومصاريف العلاج الفعلية..."
              className="w-full p-2.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-slate-700 font-semibold">التوصية بالمبلغ ونوع المساعدة</label>
            <textarea
              rows={2}
              value={recommendedChanges}
              onChange={(e) => onChangeRecommendedChanges(e.target.value)}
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
              onClick={onClose}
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
    </ModalPortal>
  );
}
