'use client';

import React, { useState } from 'react';
import { Plus, Users } from 'lucide-react';
import type { SurveyRelativeEntry, SurveySection4Relatives } from '@/types';
import { CalmBooleanToggle } from '@/components/ui/calm-boolean-toggle';
import type { FieldJumpTarget } from '../hooks/use-field-focus-jump';
import { CompactMemberCard } from './compact-member-card';
import { RelativeEntryCard } from './relative-entry-card';
import {
  createNewRelativeEntry,
  getRelativeCompleteness,
  parseMemberJumpIndex,
} from './member-step-helpers';

export { createNewRelativeEntry };

export interface Step4RelativesProps {
  section4: SurveySection4Relatives;
  onChange: (next: SurveySection4Relatives) => void;
  focusFieldRequest?: FieldJumpTarget | null;
}

export function Step4Relatives({
  section4,
  onChange,
  focusFieldRequest,
}: Step4RelativesProps) {
  const [editingRelId, setEditingRelId] = useState<string | null>(null);
  const [editSnapshot, setEditSnapshot] = useState<SurveyRelativeEntry | null>(null);
  const [newRelDraft, setNewRelDraft] = useState<SurveyRelativeEntry | null>(null);
  const [dismissedJumpTick, setDismissedJumpTick] = useState(0);

  const jumpTargetIndex = parseMemberJumpIndex(focusFieldRequest?.fieldId, 'resident');
  const jumpRelId =
    jumpTargetIndex !== null ? section4.relatives[jumpTargetIndex]?.id ?? null : null;
  const isJumpAutoExpanded = Boolean(
    jumpRelId &&
      focusFieldRequest &&
      dismissedJumpTick !== focusFieldRequest.tick &&
      !newRelDraft
  );
  const activeEditingId = editingRelId ?? (isJumpAutoExpanded ? jumpRelId : null);

  const dismissJump = () => {
    if (focusFieldRequest) setDismissedJumpTick(focusFieldRequest.tick);
  };

  const handleToggleHasRelatives = (hasOtherRelatives: boolean) => {
    dismissJump();
    if (hasOtherRelatives) {
      onChange({ ...section4, hasOtherRelatives: true });
      if (section4.relatives.length === 0 && !newRelDraft) {
        setNewRelDraft(createNewRelativeEntry(1));
        setEditingRelId(null);
      }
    } else {
      setNewRelDraft(null);
      setEditingRelId(null);
      setEditSnapshot(null);
      onChange({ ...section4, hasOtherRelatives: false });
    }
  };

  const handleOpenAddForm = () => {
    dismissJump();
    setEditingRelId(null);
    setEditSnapshot(null);
    setNewRelDraft(createNewRelativeEntry(section4.relatives.length + 1));
  };

  const handleSaveNewRelative = () => {
    if (!newRelDraft) return;
    onChange({
      hasOtherRelatives: true,
      relatives: [...section4.relatives, newRelDraft],
    });
    setNewRelDraft(null);
  };

  const handleStartEdit = (rel: SurveyRelativeEntry) => {
    dismissJump();
    setNewRelDraft(null);
    setEditSnapshot(structuredClone(rel));
    setEditingRelId(rel.id);
  };

  const handleCancelEdit = (relId: string) => {
    dismissJump();
    if (editSnapshot && editSnapshot.id === relId) {
      onChange({
        ...section4,
        relatives: section4.relatives.map((r) => (r.id === relId ? editSnapshot : r)),
      });
    }
    setEditingRelId(null);
    setEditSnapshot(null);
  };

  const handleSaveEdit = () => {
    dismissJump();
    setEditingRelId(null);
    setEditSnapshot(null);
  };

  const handleRemoveRelative = (id: string) => {
    dismissJump();
    if (editingRelId === id) {
      setEditingRelId(null);
      setEditSnapshot(null);
    }
    const remaining = section4.relatives.filter((r) => r.id !== id);
    onChange({ hasOtherRelatives: remaining.length > 0, relatives: remaining });
  };

  const updateRelative = (
    id: string,
    updater: (prev: SurveyRelativeEntry) => SurveyRelativeEntry
  ) => {
    onChange({
      ...section4,
      relatives: section4.relatives.map((r) => (r.id === id ? updater(r) : r)),
    });
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-slate-900">
            هل يعيش مع الأسرة أفراد آخرون؟ (أب، أم، أخ، أخت، حماة...)
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            سجّل أي فرد مقيم بصفة دائمة في نفس المسكن ويعتمد على ميزانية الأسرة
          </p>
        </div>

        <CalmBooleanToggle
          id="field-s4-has-relatives"
          value={section4.hasOtherRelatives}
          onChange={handleToggleHasRelatives}
        />
      </div>

      {section4.hasOtherRelatives === true ? (
        <div className="space-y-3">
          {section4.relatives.map((rel, idx) => {
            if (activeEditingId === rel.id) {
              return (
                <RelativeEntryCard
                  key={rel.id}
                  rel={rel}
                  index={idx}
                  onUpdate={(updater) => updateRelative(rel.id, updater)}
                  onSave={handleSaveEdit}
                  onCancel={() => handleCancelEdit(rel.id)}
                />
              );
            }

            const status = getRelativeCompleteness(rel);
            return (
              <CompactMemberCard
                key={rel.id}
                id={`field-s4-resident-${idx + 1}`}
                index={idx}
                variant="resident"
                name={rel.fullNameQuad}
                age={rel.age}
                relation={rel.relationToBreadwinner}
                educationLabel={rel.educationLevel}
                workLabel={rel.workAbility}
                hasIllness={rel.medical.hasIllness}
                diseases={rel.medical.diseases}
                isComplete={status.isComplete}
                missingHint={status.missingHint}
                onEdit={() => handleStartEdit(rel)}
                onRemove={() => handleRemoveRelative(rel.id)}
              />
            );
          })}

          {newRelDraft ? (
            <RelativeEntryCard
              rel={newRelDraft}
              index={section4.relatives.length}
              isNew
              onUpdate={(updater) =>
                setNewRelDraft((prev) => (prev ? updater(prev) : prev))
              }
              onSave={handleSaveNewRelative}
              onCancel={() => setNewRelDraft(null)}
            />
          ) : (
            <button
              id="field-s4-relatives-add"
              type="button"
              onClick={handleOpenAddForm}
              className="w-full py-3 rounded-xl border border-dashed border-slate-300 hover:border-[var(--brand-primary)] bg-slate-50/70 hover:bg-[var(--brand-tint)] text-xs font-bold text-[var(--brand-primary)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus size={15} />
              <span>إضافة فرد مقيم</span>
            </button>
          )}
        </div>
      ) : section4.hasOtherRelatives === false ? (
        <div className="p-6 rounded-xl border border-slate-200 bg-slate-50/60 text-center space-y-1">
          <Users size={22} className="text-slate-400 mx-auto" />
          <p className="text-xs font-bold text-slate-700">
            تم تحديد عدم وجود أفراد آخرين مقيمين مع الأسرة
          </p>
          <p className="text-[11px] text-slate-500">
            يمكنك المتابعة إلى القسم الخامس (السكن والدخل والالتزامات والأملاك)
          </p>
        </div>
      ) : (
        <div className="p-6 rounded-xl border border-dashed border-slate-200 bg-slate-50/40 text-center space-y-1">
          <Users size={22} className="text-slate-400 mx-auto" />
          <p className="text-xs font-semibold text-slate-600">
            يرجى اختيار (نعم) أو (لا) أعلاه لتحديد موقف الأفراد الآخرين المقيمين
          </p>
        </div>
      )}
    </div>
  );
}
