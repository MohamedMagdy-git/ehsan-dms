'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';

interface Step6CustomPackageInputProps {
  existingValues: string[];
  onAdd: (packageLabel: string) => void;
}

export function Step6CustomPackageInput({
  existingValues,
  onAdd,
}: Step6CustomPackageInputProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isAdding) inputRef.current?.focus();
  }, [isAdding]);

  const handleSave = () => {
    const clean = draft.trim();
    if (!clean) {
      setError('يرجى كتابة اسم الحزمة المخصصة.');
      return;
    }
    if (existingValues.some((v) => v.trim() === clean)) {
      setError('هذه الحزمة موجودة بالفعل في القائمة.');
      return;
    }
    onAdd(clean);
    setDraft('');
    setError('');
    setIsAdding(false);
  };

  if (!isAdding) {
    return (
      <button
        type="button"
        onClick={() => {
          setIsAdding(true);
          setError('');
        }}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-slate-300 bg-white text-slate-600 hover:border-[#005756] hover:text-[#005756] text-xs font-medium transition-colors cursor-pointer"
      >
        <Plus size={13} className="shrink-0" />
        <span>إضافة حزمة مخصصة</span>
      </button>
    );
  }

  return (
    <div className="p-2.5 bg-slate-50/80 border border-slate-200 rounded-xl space-y-1.5">
      <div className="flex items-center gap-1.5">
        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            if (error) setError('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSave();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              setDraft('');
              setError('');
              setIsAdding(false);
            }
          }}
          placeholder="اكتب اسم حزمة الدعم المخصصة (مثال: مصروفات دراسية)..."
          className="flex-1 h-9 px-3 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-[#005756]"
        />
        <button
          type="button"
          onClick={handleSave}
          aria-label="حفظ الحزمة المخصصة"
          className="h-9 px-3 bg-[#005756] hover:bg-[var(--brand-primary-hover)] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
        >
          <Check size={14} />
          <span>حفظ</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setDraft('');
            setError('');
            setIsAdding(false);
          }}
          aria-label="إلغاء"
          className="h-9 w-9 inline-flex items-center justify-center bg-white border border-slate-200 text-slate-500 hover:text-slate-700 rounded-lg transition-colors cursor-pointer shrink-0"
        >
          <X size={14} />
        </button>
      </div>
      {error && <p className="text-[11px] font-medium text-rose-600">{error}</p>}
    </div>
  );
}
