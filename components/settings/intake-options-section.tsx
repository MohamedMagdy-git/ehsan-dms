'use client';

import React, { useState } from 'react';
import { Plus, Edit2, Trash2, Lock } from 'lucide-react';
import { OptionOrigin } from '@/types';
import type { IntakeOptionActionResult } from '@/context/slices/use-intake-options-actions';

export interface IntakeOptionDisplayItem {
  id: string;
  label: string;
  description?: string;
  isActive: boolean;
  origin: OptionOrigin;
}

interface IntakeOptionsSectionProps {
  title: string;
  subtitle: string;
  inputPlaceholder?: string;
  supportsDescription?: boolean;
  readOnlyMode?: boolean;
  readOnlyNotice?: string;
  items: IntakeOptionDisplayItem[];
  onQuickAdd?: (data: {
    label: string;
    description?: string;
  }) => IntakeOptionActionResult<unknown>;
  onEdit?: (item: IntakeOptionDisplayItem) => void;
  onToggle?: (item: IntakeOptionDisplayItem) => void;
  onDelete?: (item: IntakeOptionDisplayItem) => void;
}

export function IntakeOptionsSection({
  title,
  subtitle,
  inputPlaceholder = '',
  supportsDescription = false,
  readOnlyMode = false,
  readOnlyNotice,
  items,
  onQuickAdd,
  onEdit,
  onToggle,
  onDelete,
}: IntakeOptionsSectionProps) {
  const [newLabel, setNewLabel] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [addError, setAddError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onQuickAdd) return;
    const res = onQuickAdd({
      label: newLabel,
      ...(supportsDescription ? { description: newDescription } : {}),
    });
    if (!res.ok) {
      setAddError(res.error || 'تعذر إضافة الخيار.');
      return;
    }
    setNewLabel('');
    setNewDescription('');
    setAddError('');
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
            <span>{title}</span>
            <span className="tabular-nums text-xs font-semibold text-slate-500">
              ({items.length})
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        {readOnlyMode && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 shrink-0">
            <Lock size={12} className="text-slate-400" />
            <span>فئات ثابتة ومقفولة</span>
          </span>
        )}
      </div>

      {readOnlyMode && readOnlyNotice && (
        <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-100 text-xs text-slate-600">
          {readOnlyNotice}
        </div>
      )}

      {!readOnlyMode && onQuickAdd && (
        <form
          onSubmit={handleSubmit}
          className="px-5 py-3.5 bg-slate-50/60 border-b border-slate-100 space-y-2"
        >
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              value={newLabel}
              onChange={(e) => {
                setNewLabel(e.target.value);
                if (addError) setAddError('');
              }}
              placeholder={inputPlaceholder}
              className="flex-1 h-9 px-3 text-xs text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-1 focus:ring-teal-700/20"
            />
            {supportsDescription && (
              <input
                type="text"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="وصف مختصر (اختياري)"
                className="sm:w-56 h-9 px-3 text-xs text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-[var(--brand-primary)] focus:ring-1 focus:ring-teal-700/20"
              />
            )}
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-700"
            >
              <Plus size={14} className="shrink-0" />
              <span>إضافة خيار</span>
            </button>
          </div>
          {addError && (
            <p className="text-[11px] font-medium text-rose-600">{addError}</p>
          )}
        </form>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-right border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50/50 border-b border-slate-200/70 text-slate-600 font-semibold">
              <th className="py-2.5 px-5 whitespace-nowrap">المسمى</th>
              <th className="py-2.5 px-4 whitespace-nowrap">المصدر</th>
              <th className="py-2.5 px-4 whitespace-nowrap">الحالة</th>
              {!readOnlyMode && (
                <th className="py-2.5 px-5 text-center whitespace-nowrap">إجراءات</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => {
              const isSystem = item.origin === 'system';
              return (
                <tr key={item.id} className="hover:bg-slate-50/40 transition-colors">
                  <td className="py-3 px-5">
                    <div className="font-semibold text-slate-900">{item.label}</div>
                    {item.description && (
                      <div className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                        {item.description}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {item.origin === 'field' ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-[var(--brand-tint)] text-[var(--brand-primary)] border border-[var(--brand-primary)]/20">
                        ميداني
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200/80">
                        نظام
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {readOnlyMode ? (
                      <span className="text-xs font-semibold text-[var(--brand-primary)]">
                        معتمد ومفعّل
                      </span>
                    ) : (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={item.isActive}
                        onClick={() => onToggle?.(item)}
                        className="inline-flex items-center gap-2.5 cursor-pointer rounded-lg p-1 -m-1 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-700"
                      >
                        <span
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center justify-start p-0.5 rounded-full transition-colors duration-150 ${
                            item.isActive ? 'bg-[var(--brand-primary)]' : 'bg-slate-200'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-150 ${
                              item.isActive ? '-translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </span>
                        <span
                          className={`text-xs font-medium ${
                            item.isActive ? 'text-slate-800' : 'text-slate-500'
                          }`}
                        >
                          {item.isActive ? 'مفعّل' : 'متوقف'}
                        </span>
                      </button>
                    )}
                  </td>
                  {!readOnlyMode && (
                    <td className="py-3 px-5 text-center whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEdit?.(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                        >
                          <Edit2 size={13} className="text-slate-400 shrink-0" />
                          <span>تعديل</span>
                        </button>
                        <button
                          type="button"
                          disabled={isSystem}
                          onClick={() => onDelete?.(item)}
                          title={
                            isSystem
                              ? 'خيار نظام أساسي لا يمكن حذفه — يمكنك تعطيله بدلاً من ذلك'
                              : 'حذف الخيار'
                          }
                          className={`p-1.5 bg-white border border-slate-200/80 rounded-lg transition-colors ${
                            isSystem
                              ? 'text-slate-300 opacity-50 cursor-not-allowed'
                              : 'text-slate-400 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 cursor-pointer'
                          }`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
