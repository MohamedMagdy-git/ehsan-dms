'use client';

import React from 'react';
import { Lock } from 'lucide-react';
import type { ResearcherProfile } from '@/types';

const SUGGESTED_ROLE_TITLES = [
  'باحث ميداني معتمد',
  'متطوع أبحاث اجتماعية',
  'أخصائي اجتماعي وباحث ميداني',
  'منسق زيارات ميدانية',
];

interface ResearcherIdentityFieldsProps {
  isSelfProfileMode: boolean;
  editingResearcher?: ResearcherProfile | null;
  name: string;
  roleTitle: string;
  onNameChange: (value: string) => void;
  onRoleTitleChange: (value: string) => void;
}

export function ResearcherIdentityFields({
  isSelfProfileMode,
  editingResearcher,
  name,
  roleTitle,
  onNameChange,
  onRoleTitleChange,
}: ResearcherIdentityFieldsProps) {
  if (isSelfProfileMode && editingResearcher) {
    return (
      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-sm font-bold text-slate-900">
              {editingResearcher.name}
            </span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="text-xs font-medium text-slate-600">
              {editingResearcher.roleTitle}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200/80 text-[11px] font-medium">
            <Lock size={11} className="text-slate-400 shrink-0" />
            <span>معتمد من الإدارة</span>
          </span>
        </div>
        <p className="text-[11px] text-slate-500 leading-relaxed">
          الاسم والصفة الإدارية وحالة الحساب بيانات تُدار من لوحة الإدارة، ويمكنك تعديل بيانات التواصل بالأسفل.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
        <div className="space-y-1.5">
          <label
            htmlFor="researcher-name-input"
            className="block text-xs font-semibold text-slate-700"
          >
            اسم الباحث / المتطوع <span className="text-slate-400">*</span>
          </label>
          <input
            id="researcher-name-input"
            type="text"
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="مثال: أ. محمد عبد الرحمن"
            className="w-full h-10 px-3 bg-white border border-slate-200/80 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:border-[var(--brand-primary)]"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="researcher-role-input"
            className="block text-xs font-semibold text-slate-700"
          >
            الصفة في فريق البحث
          </label>
          <input
            id="researcher-role-input"
            type="text"
            value={roleTitle}
            onChange={(e) => onRoleTitleChange(e.target.value)}
            placeholder="مثال: باحث ميداني معتمد"
            className="w-full h-10 px-3 bg-white border border-slate-200/80 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:border-[var(--brand-primary)]"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 -mt-1.5">
        <span className="text-[11px] text-slate-400 ml-1">اختيار سريع للصفة:</span>
        {SUGGESTED_ROLE_TITLES.map((title) => {
          const isSelected = roleTitle.trim() === title;
          return (
            <button
              key={title}
              type="button"
              onClick={() => onRoleTitleChange(title)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[var(--brand-primary)] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {title}
            </button>
          );
        })}
      </div>
    </>
  );
}
