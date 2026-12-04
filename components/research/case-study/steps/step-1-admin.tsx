'use client';

import React, { useMemo } from 'react';
import type { NeedReasonCategory, SurveySection1AdminReasons } from '@/types';
import { useApp } from '@/context/app-context';
import { canonicalizeNeedReasonLabel } from '@/lib/survey-field-normalizers';
import { QuickOptionChips } from '@/components/cases/quick-option-chips';
import { ResearcherSelect } from '@/components/cases/researcher-select';
import { CalmFileUploader } from '@/components/ui/calm-file-uploader';
import type { EditCaseMetaFields, UnifiedSurveyMode } from '../types';
import { toSingleAttachmentFiles } from './attachment-helpers';
import { Step1EditMetaCard } from './step-1-edit-meta-card';
import {
  Step1NeedReasonsGrid,
  type NeedReasonCardOption,
} from './step-1-need-reasons-grid';

export interface Step1AdminProps {
  section1: SurveySection1AdminReasons;
  onChange: (next: SurveySection1AdminReasons) => void;
  breadwinnerMaritalStatus: string;
  mode?: UnifiedSurveyMode;
  editMeta?: EditCaseMetaFields;
  onUpdateEditMeta?: (updates: Partial<EditCaseMetaFields>) => void;
}

export function Step1Admin({
  section1,
  onChange,
  breadwinnerMaritalStatus,
  mode = 'survey',
  editMeta,
  onUpdateEditMeta,
}: Step1AdminProps) {
  const { needReasons, referralSources, addNeedReason, addReferralSource } = useApp();

  const canonicalSelectedReasons = useMemo(
    () =>
      Array.from(
        new Set(section1.needReasons.map((r) => canonicalizeNeedReasonLabel(r)).filter(Boolean))
      ),
    [section1.needReasons]
  );

  const needReasonCards = useMemo<NeedReasonCardOption[]>(() => {
    const base: NeedReasonCardOption[] = [];
    const seen = new Set<string>();
    needReasons
      .filter((r) => r.isActive)
      .forEach((r) => {
        const label = canonicalizeNeedReasonLabel(r.label);
        if (label && !seen.has(label)) {
          seen.add(label);
          base.push({ id: r.id, label, description: r.description });
        }
      });
    canonicalSelectedReasons.forEach((selectedLabel, idx) => {
      if (!seen.has(selectedLabel)) {
        seen.add(selectedLabel);
        base.push({ id: `selected-nr-${idx}`, label: selectedLabel });
      }
    });
    return base;
  }, [needReasons, canonicalSelectedReasons]);

  const referralSourceChips = useMemo(() => {
    const base = referralSources
      .filter((r) => r.isActive)
      .map((r) => ({ id: r.id, label: r.label }));
    const current = section1.referralMethod.trim();
    if (current && !base.some((item) => item.label === current)) {
      base.push({ id: 'selected-ref-current', label: current });
    }
    return base;
  }, [referralSources, section1.referralMethod]);

  const toggleNeedReason = (reason: NeedReasonCategory) => {
    const canonical = canonicalizeNeedReasonLabel(reason);
    if (!canonical) return;
    const exists = canonicalSelectedReasons.includes(canonical);
    const nextReasons = exists
      ? canonicalSelectedReasons.filter((r) => r !== canonical)
      : [...canonicalSelectedReasons, canonical];
    onChange({
      ...section1,
      needReasons: nextReasons,
    });
  };

  const isOrphanSelected = canonicalSelectedReasons.includes('أيتام');
  const isWidowedOrDivorced =
    breadwinnerMaritalStatus === 'أرمل/ة' ||
    breadwinnerMaritalStatus === 'مطلق/ة' ||
    breadwinnerMaritalStatus === 'منفصل/ة';
  const showDeathOrDivorceSlot = isOrphanSelected || isWidowedOrDivorced;

  return (
    <div className="space-y-4">
      <div id="field-s1-need-reasons" className="p-4 rounded-xl border border-slate-200 bg-white space-y-3.5">
        <Step1NeedReasonsGrid
          options={needReasonCards}
          selectedValues={canonicalSelectedReasons}
          onToggle={(label) => toggleNeedReason(label)}
          onQuickAdd={(newLabel) => {
            const res = addNeedReason({ label: newLabel, origin: 'field' });
            if (res.ok && res.item && !section1.needReasons.includes(res.item.label)) {
              onChange({
                ...section1,
                needReasons: [...section1.needReasons, res.item.label],
              });
            }
            return res;
          }}
        />

        {showDeathOrDivorceSlot && (
          <div className="pt-3 border-t border-slate-200/80 space-y-1.5">
            <CalmFileUploader
              id="field-s1-death-divorce-cert"
              label="شهادة الوفاة / قسيمة الطلاق (مطلوب لحالات الأيتام أو الأرامل والمطلقات)"
              files={toSingleAttachmentFiles(
                's1-death-divorce',
                section1.deathOrDivorceCertificateFile,
                section1.attachmentMeta?.deathOrDivorce
              )}
              onUpload={(uploaded) => {
                const first = uploaded[0];
                if (!first) return;
                onChange({
                  ...section1,
                  deathOrDivorceCertificateFile: first.name,
                  attachmentMeta: {
                    ...(section1.attachmentMeta || {}),
                    deathOrDivorce: first,
                  },
                });
              }}
              onRemove={() => {
                const nextMeta = { ...(section1.attachmentMeta || {}) };
                delete nextMeta.deathOrDivorce;
                onChange({
                  ...section1,
                  deathOrDivorceCertificateFile: undefined,
                  attachmentMeta: nextMeta,
                });
              }}
            />
          </div>
        )}
      </div>

      <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3.5">
        <h4 className="text-xs font-bold text-slate-800 border-b border-slate-100 pb-2">
          البيانات الإدارية للزيارة ومصدر الترشيح
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div id="field-s1-case-manager">
            <ResearcherSelect
              value={section1.caseManagerName}
              onChange={(val) => onChange({ ...section1, caseManagerName: val })}
              label="مسؤول الحالة"
              required
              labelClassName="text-slate-700 font-bold"
              selectClassName="bg-slate-50 border-slate-200 text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">
              الزائر <span className="text-slate-400 font-normal">(اختياري)</span>
            </label>
            <input
              type="text"
              value={section1.visitorName}
              onChange={(e) => onChange({ ...section1, visitorName: e.target.value })}
              placeholder="اسم الباحث أو الزائر الميداني..."
              className="w-full h-10 px-3 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">
              تاريخ الزيارة <span className="text-rose-600">*</span>
            </label>
            <input
              id="field-s1-visit-date"
              type="date"
              value={section1.visitDate}
              onChange={(e) => onChange({ ...section1, visitDate: e.target.value })}
              className="w-full h-10 px-3 text-xs font-semibold tabular-nums bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">
              تفاصيل إضافية عن مصدر الترشيح{' '}
              <span className="text-slate-400 font-normal">(إن وجدت)</span>
            </label>
            <input
              type="text"
              value={section1.referralMethod}
              onChange={(e) => onChange({ ...section1, referralMethod: e.target.value })}
              placeholder="اختر من الأزرار أو اكتب مصدر الترشيح..."
              className="w-full h-10 px-3 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[var(--brand-primary)]"
            />
          </div>
        </div>

        <div id="field-s1-referral-method" className="pt-2 border-t border-slate-100">
          <QuickOptionChips
            label="طريقة وصول الحالة (مصدر الترشيح)"
            required
            helperText="اختر مصدراً"
            options={referralSourceChips}
            selectedValues={section1.referralMethod ? [section1.referralMethod] : []}
            onToggle={(label) => onChange({ ...section1, referralMethod: label })}
            addButtonLabel="+ مصدر آخر"
            inputPlaceholder="اكتب مصدر ترشيح جديد (مثال: مستوصف الخير)..."
            onQuickAdd={(newLabel) => {
              const res = addReferralSource({ label: newLabel, origin: 'field' });
              if (res.ok && res.item) {
                onChange({ ...section1, referralMethod: res.item.label });
              }
              return res;
            }}
          />
        </div>
      </div>

      {mode === 'edit' && editMeta && onUpdateEditMeta && (
        <Step1EditMetaCard editMeta={editMeta} onUpdateEditMeta={onUpdateEditMeta} />
      )}
    </div>
  );
}
