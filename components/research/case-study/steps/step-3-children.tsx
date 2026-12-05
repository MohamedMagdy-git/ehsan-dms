'use client';

import React, { useState } from 'react';
import { Plus, Users } from 'lucide-react';
import type { SurveyChildEntry, SurveySection3Children } from '@/types';
import { CalmBooleanToggle } from '@/components/ui/calm-boolean-toggle';
import type { FieldJumpTarget } from '../hooks/use-field-focus-jump';
import { CompactMemberCard } from './compact-member-card';
import { ChildEntryCard } from './child-entry-card';
import {
  createNewChildEntry,
  getChildCompleteness,
  parseMemberJumpIndex,
} from './member-step-helpers';

export { createNewChildEntry };

export interface Step3ChildrenProps {
  section3: SurveySection3Children;
  onChange: (next: SurveySection3Children) => void;
  focusFieldRequest?: FieldJumpTarget | null;
}

export function Step3Children({
  section3,
  onChange,
  focusFieldRequest,
}: Step3ChildrenProps) {
  const [editingChildId, setEditingChildId] = useState<string | null>(null);
  const [editSnapshot, setEditSnapshot] = useState<SurveyChildEntry | null>(null);
  const [newChildDraft, setNewChildDraft] = useState<SurveyChildEntry | null>(null);
  const [dismissedJumpTick, setDismissedJumpTick] = useState(0);

  const jumpTargetIndex = parseMemberJumpIndex(focusFieldRequest?.fieldId, 'child');
  const jumpChildId =
    jumpTargetIndex !== null ? section3.children[jumpTargetIndex]?.id ?? null : null;
  const isJumpAutoExpanded = Boolean(
    jumpChildId &&
      focusFieldRequest &&
      dismissedJumpTick !== focusFieldRequest.tick &&
      !newChildDraft
  );
  const activeEditingId = editingChildId ?? (isJumpAutoExpanded ? jumpChildId : null);

  const dismissJump = () => {
    if (focusFieldRequest) setDismissedJumpTick(focusFieldRequest.tick);
  };

  const handleToggleHasChildren = (hasChildren: boolean) => {
    dismissJump();
    if (hasChildren) {
      onChange({ ...section3, hasChildren: true });
      if (section3.children.length === 0 && !newChildDraft) {
        setNewChildDraft(createNewChildEntry(1));
        setEditingChildId(null);
      }
    } else {
      setNewChildDraft(null);
      setEditingChildId(null);
      setEditSnapshot(null);
      onChange({ ...section3, hasChildren: false });
    }
  };

  const handleOpenAddForm = () => {
    dismissJump();
    setEditingChildId(null);
    setEditSnapshot(null);
    setNewChildDraft(createNewChildEntry(section3.children.length + 1));
  };

  const handleSaveNewChild = () => {
    if (!newChildDraft) return;
    onChange({
      hasChildren: true,
      children: [...section3.children, newChildDraft],
    });
    setNewChildDraft(null);
  };

  const handleStartEdit = (child: SurveyChildEntry) => {
    dismissJump();
    setNewChildDraft(null);
    setEditSnapshot(structuredClone(child));
    setEditingChildId(child.id);
  };

  const handleCancelEdit = (childId: string) => {
    dismissJump();
    if (editSnapshot && editSnapshot.id === childId) {
      onChange({
        ...section3,
        children: section3.children.map((c) => (c.id === childId ? editSnapshot : c)),
      });
    }
    setEditingChildId(null);
    setEditSnapshot(null);
  };

  const handleSaveEdit = () => {
    dismissJump();
    setEditingChildId(null);
    setEditSnapshot(null);
  };

  const handleRemoveChild = (id: string) => {
    dismissJump();
    if (editingChildId === id) {
      setEditingChildId(null);
      setEditSnapshot(null);
    }
    const remaining = section3.children.filter((c) => c.id !== id);
    onChange({ hasChildren: remaining.length > 0, children: remaining });
  };

  const updateChild = (
    id: string,
    updater: (prev: SurveyChildEntry) => SurveyChildEntry
  ) => {
    onChange({
      ...section3,
      children: section3.children.map((c) => (c.id === id ? updater(c) : c)),
    });
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-slate-900">هل لدى عائل الأسرة أبناء؟</h4>
          <p className="text-xs text-slate-500 mt-0.5">
            أضف بيانات كل ابن أو ابنة وموقفهم الدراسي والصحي ومرفق الهوية
          </p>
        </div>

        <CalmBooleanToggle
          id="field-s3-has-children"
          value={section3.hasChildren}
          onChange={handleToggleHasChildren}
        />
      </div>

      {section3.hasChildren === true ? (
        <div className="space-y-3">
          {section3.children.map((child, idx) => {
            if (activeEditingId === child.id) {
              return (
                <ChildEntryCard
                  key={child.id}
                  child={child}
                  index={idx}
                  onUpdate={(updater) => updateChild(child.id, updater)}
                  onSave={handleSaveEdit}
                  onCancel={() => handleCancelEdit(child.id)}
                />
              );
            }

            const status = getChildCompleteness(child);
            return (
              <CompactMemberCard
                key={child.id}
                id={`field-s3-child-${idx + 1}`}
                index={idx}
                variant="child"
                name={child.name}
                age={child.age}
                educationLabel={child.educationStatus}
                workLabel={child.workStatus}
                hasIllness={child.medical.hasIllness}
                diseases={child.medical.diseases}
                isComplete={status.isComplete}
                missingHint={status.missingHint}
                onEdit={() => handleStartEdit(child)}
                onRemove={() => handleRemoveChild(child.id)}
              />
            );
          })}

          {newChildDraft ? (
            <ChildEntryCard
              child={newChildDraft}
              index={section3.children.length}
              isNew
              onUpdate={(updater) =>
                setNewChildDraft((prev) => (prev ? updater(prev) : prev))
              }
              onSave={handleSaveNewChild}
              onCancel={() => setNewChildDraft(null)}
            />
          ) : (
            <button
              id="field-s3-children-add"
              type="button"
              onClick={handleOpenAddForm}
              className="w-full py-3 rounded-xl border border-dashed border-slate-300 hover:border-[var(--brand-primary)] bg-slate-50/70 hover:bg-[var(--brand-tint)] text-xs font-bold text-[var(--brand-primary)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus size={15} />
              <span>إضافة ابن جديد</span>
            </button>
          )}
        </div>
      ) : section3.hasChildren === false ? (
        <div className="p-6 rounded-xl border border-slate-200 bg-slate-50/60 text-center space-y-1">
          <Users size={22} className="text-slate-400 mx-auto" />
          <p className="text-xs font-bold text-slate-700">
            تم تحديد عدم وجود أبناء لعائل الأسرة
          </p>
          <p className="text-[11px] text-slate-500">
            يمكنك الانتقال مباشرة إلى القسم الرابع (أفراد آخرون مقيمون مع الأسرة)
          </p>
        </div>
      ) : (
        <div className="p-6 rounded-xl border border-dashed border-slate-200 bg-slate-50/40 text-center space-y-1">
          <Users size={22} className="text-slate-400 mx-auto" />
          <p className="text-xs font-semibold text-slate-600">
            يرجى اختيار (نعم) أو (لا) أعلاه لتحديد موقف الأبناء
          </p>
        </div>
      )}
    </div>
  );
}
