'use client';

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import type { ResearcherProfile } from '@/types';

export interface ResearcherDeactivateModalProps {
  isOpen: boolean;
  researcher: ResearcherProfile | null;
  assignedCasesCount: number;
  visitsCount: number;
  onClose: () => void;
  onConfirm: () => void;
}

export function ResearcherDeactivateModal({
  isOpen,
  researcher,
  assignedCasesCount,
  visitsCount,
  onClose,
  onConfirm,
}: ResearcherDeactivateModalProps) {
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !researcher || typeof document === 'undefined') return null;

  return createPortal(
    <div
      dir="rtl"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[70] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="researcher-deactivate-modal-title"
    >
      <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200/80 shadow-xl overflow-hidden text-right my-auto">
        <div className="px-5 py-4 bg-slate-50/80 border-b border-slate-200/80 flex items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <h3
              id="researcher-deactivate-modal-title"
              className="text-base font-bold text-slate-900"
            >
              إيقاف حساب الباحث مؤقتاً
            </h3>
            <p className="text-xs font-medium text-slate-500 truncate">
              {researcher.name} · {researcher.roleTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs text-slate-600 leading-relaxed">
            <p className="font-semibold text-slate-800">
              ماذا يحدث عند إيقاف حساب الباحث؟
            </p>
            <ul className="space-y-1.5 list-disc list-inside text-slate-600">
              <li>
                يُمنع الحساب فوراً من تسجيل الدخول لبورتال الباحث أو إسناد حالات جديدة له.
              </li>
              <li>
                <strong>السجل التاريخي محفوظ بالكامل:</strong> الحالات المسندة حالياً (
                {assignedCasesCount}) وتقارير الزيارات السابقة ({visitsCount}) تبقى محفوظة باسمه دون حذف.
              </li>
              <li>
                يمكن إعادة تفعيل الحساب في أي وقت بضغطة واحدة من ملف الباحث.
              </li>
            </ul>
          </div>

          <div className="pt-1 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              تراجع
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              تأكيد إيقاف الحساب
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
