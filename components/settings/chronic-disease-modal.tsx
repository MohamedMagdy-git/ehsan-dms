'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { ChronicDiseaseConfig } from '@/types';
import { AmountInput } from '@/components/common/amount-input';
import { ModalPortal } from '@/components/ui/modal-portal';

interface ChronicDiseaseModalProps {
  isOpen: boolean;
  editingDisease: ChronicDiseaseConfig | null;
  onClose: () => void;
  onSave: (data: { name: string; defaultMonthlyCost: number }) => void;
}

export function ChronicDiseaseModal({
  isOpen,
  editingDisease,
  onClose,
  onSave,
}: ChronicDiseaseModalProps) {
  const [prevDisease, setPrevDisease] = useState(editingDisease);
  const [name, setName] = useState(editingDisease?.name ?? '');
  const [cost, setCost] = useState<number>(editingDisease?.defaultMonthlyCost ?? 400);
  const [error, setError] = useState('');

  if (prevDisease !== editingDisease) {
    setPrevDisease(editingDisease);
    setName(editingDisease?.name ?? '');
    setCost(editingDisease?.defaultMonthlyCost ?? 400);
    setError('');
  }

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('من فضلك اكتب اسم المرض المزمن أولاً.');
      return;
    }
    onSave({ name: trimmed, defaultMonthlyCost: Math.max(0, Number(cost) || 0) });
  };

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
        onClick={onClose}
      >
      <div
        className="bg-white rounded-xl shadow-xl border border-slate-200/80 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-white">
          <div>
            <h3 className="font-bold text-slate-800 text-base">
              {editingDisease ? 'تعديل بيانات المرض المزمن' : 'إضافة مرض مزمن جديد'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              تحديد اسم المرض ومتوسط تكلفة العلاج الشهرية الافتراضية
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="إغلاق"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50/70 border border-rose-200/80 text-rose-600 rounded-lg text-xs font-medium">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="disease-name-input"
              className="block text-xs font-semibold text-slate-700"
            >
              اسم المرض أو الحالة المزمنة <span className="text-rose-600">*</span>
            </label>
            <input
              id="disease-name-input"
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="مثال: ضمور عضلات / غسيل كلى / سكري مزمن"
              className="w-full h-10 px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-1 focus:ring-teal-700/20"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="disease-cost-input"
              className="block text-xs font-semibold text-slate-700"
            >
              متوسط التكلفة الشهرية التقديرية
            </label>
            <AmountInput
              id="disease-cost-input"
              value={cost}
              onChange={setCost}
              size="md"
              min={0}
              max={25000}
              step={50}
              currency="ج.م/شهر"
              className="w-full"
              inputClassName="font-semibold"
            />
            <p className="text-[11px] text-slate-500">
              تظهر هذه التكلفة تلقائياً عند اختيار المرض في استمارة البحث الميداني مع إمكانية تعديلها.
            </p>
          </div>

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 bg-white border border-slate-200/80 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="h-9 px-5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              {editingDisease ? 'حفظ التعديلات' : 'إضافة للقائمة'}
            </button>
          </div>
        </form>
        </div>
      </div>
    </ModalPortal>
  );
}
