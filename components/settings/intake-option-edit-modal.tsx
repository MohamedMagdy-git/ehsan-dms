'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { IntakeOptionActionResult } from '@/context/slices/use-intake-options-actions';
import { ModalPortal } from '@/components/ui/modal-portal';

export interface EditableIntakeOptionTarget {
  kind: 'need_reason' | 'referral_source';
  id: string;
  label: string;
  description?: string;
  origin: 'system' | 'field';
}

interface IntakeOptionEditModalProps {
  target: EditableIntakeOptionTarget | null;
  onClose: () => void;
  onSave: (data: {
    label: string;
    description?: string;
  }) => IntakeOptionActionResult<unknown>;
}

export function IntakeOptionEditModal({
  target,
  onClose,
  onSave,
}: IntakeOptionEditModalProps) {
  const [prevTarget, setPrevTarget] = useState(target);
  const [label, setLabel] = useState(target?.label ?? '');
  const [description, setDescription] = useState(target?.description ?? '');
  const [error, setError] = useState('');

  if (prevTarget !== target) {
    setPrevTarget(target);
    setLabel(target?.label ?? '');
    setDescription(target?.description ?? '');
    setError('');
  }

  if (!target) return null;

  const isNeedReason = target.kind === 'need_reason';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onSave({
      label,
      ...(isNeedReason ? { description } : {}),
    });
    if (!res.ok) {
      setError(res.error || 'تعذر حفظ التعديل، راجع البيانات.');
      return;
    }
    onClose();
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
              {isNeedReason ? 'تعديل سبب الاحتياج' : 'تعديل مصدر الترشيح'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {target.origin === 'system'
                ? 'خيار أساسي للنظام — التعديل ينعكس مباشرة في الاستمارات'
                : 'خيار مضاف ميدانياً — يمكنك تعديل مسماه أو توضيحه'}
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
              htmlFor="intake-option-label-input"
              className="block text-xs font-semibold text-slate-700"
            >
              المسمى المعروض <span className="text-rose-600">*</span>
            </label>
            <input
              id="intake-option-label-input"
              type="text"
              required
              value={label}
              onChange={(e) => {
                setLabel(e.target.value);
                setError('');
              }}
              className="w-full h-10 px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-1 focus:ring-teal-700/20"
            />
          </div>

          {isNeedReason && (
            <div className="space-y-1.5">
              <label
                htmlFor="intake-option-desc-input"
                className="block text-xs font-semibold text-slate-700"
              >
                وصف مختصر للباحث (اختياري)
              </label>
              <textarea
                id="intake-option-desc-input"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="توضيح موجز يظهر للباحث عند اختيار هذا السبب..."
                className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-1 focus:ring-teal-700/20 resize-none"
              />
            </div>
          )}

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
              حفظ التعديل
            </button>
          </div>
        </form>
        </div>
      </div>
    </ModalPortal>
  );
}
