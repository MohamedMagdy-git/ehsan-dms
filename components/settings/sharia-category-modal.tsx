'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { ShariaDonationCategory } from '@/types';

interface ShariaCategoryModalProps {
  isOpen: boolean;
  editingCategory: ShariaDonationCategory | null;
  onClose: () => void;
  onSave: (data: { name: string; description: string }) => void;
}

export function ShariaCategoryModal({
  isOpen,
  editingCategory,
  onClose,
  onSave,
}: ShariaCategoryModalProps) {
  const [prevCategory, setPrevCategory] = useState(editingCategory);
  const [name, setName] = useState(editingCategory?.name ?? '');
  const [description, setDescription] = useState(editingCategory?.description ?? '');
  const [error, setError] = useState('');

  if (prevCategory !== editingCategory) {
    setPrevCategory(editingCategory);
    setName(editingCategory?.name ?? '');
    setDescription(editingCategory?.description ?? '');
    setError('');
  }

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('من فضلك اكتب اسم المصرف الأول.');
      return;
    }
    onSave({ name: name.trim(), description: description.trim() });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-xl border border-slate-200/80 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-white">
          <div>
            <h3 className="font-bold text-slate-800 text-base">
              {editingCategory ? 'تعديل المصرف الشرعي' : 'إضافة مصرف جديد'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              تحديد اسم المصرف وشروط الصرف المعتمدة
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-700"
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
              htmlFor="category-name-input"
              className="block text-xs font-semibold text-slate-700"
            >
              اسم المصرف <span className="text-rose-600">*</span>
            </label>
            <input
              id="category-name-input"
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="مثال: زكاة فطر / كفالة طالب علم / كفارة يمين"
              className="w-full h-10 px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-1 focus:ring-teal-700/20"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="category-desc-input"
              className="block text-xs font-semibold text-slate-700"
            >
              شروط الاستحقاق والصرف
            </label>
            <textarea
              id="category-desc-input"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="اكتب باختصار شروط الصرف والأسر المستهدفة من هذا البند..."
              className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-1 focus:ring-teal-700/20 resize-none"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 bg-white border border-slate-200/80 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-700"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="h-9 px-5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
            >
              {editingCategory ? 'حفظ التعديلات' : 'إضافة المصرف'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
