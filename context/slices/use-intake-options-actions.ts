import React from 'react';
import { NeedReasonConfig, OptionOrigin, ReferralSourceConfig } from '@/types';

export interface IntakeOptionActionResult<T> {
  ok: boolean;
  item?: T;
  duplicate?: T;
  error?: string;
}

export interface UseIntakeOptionsActionsParams {
  needReasons: NeedReasonConfig[];
  setNeedReasons: React.Dispatch<React.SetStateAction<NeedReasonConfig[]>>;
  referralSources: ReferralSourceConfig[];
  setReferralSources: React.Dispatch<React.SetStateAction<ReferralSourceConfig[]>>;
  addAuditLog: (action: string, details: string) => void;
}

function normalizeLabel(raw: string): string {
  return String(raw || '').trim().replace(/\s+/g, ' ');
}

function isSameLabel(a: string, b: string): boolean {
  return normalizeLabel(a).toLowerCase() === normalizeLabel(b).toLowerCase();
}

interface BaseConfigurableOption {
  id: string;
  label: string;
  isActive: boolean;
  origin: OptionOrigin;
}

function createOptionCrud<T extends BaseConfigurableOption>(params: {
  items: T[];
  setItems: React.Dispatch<React.SetStateAction<T[]>>;
  idPrefix: string;
  singularLabel: string;
  pluralLabel: string;
  addAuditLog: (action: string, details: string) => void;
}) {
  const { items, setItems, idPrefix, singularLabel, pluralLabel, addAuditLog } = params;

  const addItem = (
    rawLabel: string,
    originInput?: OptionOrigin,
    extra?: Omit<T, keyof BaseConfigurableOption>
  ): IntakeOptionActionResult<T> => {
    const cleanLabel = normalizeLabel(rawLabel);
    if (!cleanLabel) {
      return { ok: false, error: `من فضلك اكتب مسمى ${singularLabel} أولاً.` };
    }
    const duplicate = items.find((item) => isSameLabel(item.label, cleanLabel));
    if (duplicate) {
      return {
        ok: false,
        duplicate,
        error: `${singularLabel} "${duplicate.label}" موجود بالفعل في القائمة.`,
      };
    }

    const origin: OptionOrigin = originInput === 'field' ? 'field' : 'system';
    const newItem = {
      ...(extra || {}),
      id: `${idPrefix}-${origin}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: cleanLabel,
      isActive: true,
      origin,
    } as T;

    setItems((prev) => [...prev, newItem]);
    addAuditLog(
      `إضافة ${singularLabel}`,
      `تمت إضافة "${newItem.label}" (${origin === 'field' ? 'ميداني' : 'نظام'}) لقائمة ${pluralLabel}`
    );
    return { ok: true, item: newItem };
  };

  const updateItem = (
    id: string,
    updates: Partial<Pick<T, 'label' | 'isActive'>> & Record<string, unknown>
  ): IntakeOptionActionResult<T> => {
    const existing = items.find((item) => item.id === id);
    if (!existing) {
      return { ok: false, error: `${singularLabel} المطلوب تعديله غير موجود.` };
    }

    let nextLabel = existing.label;
    if (typeof updates.label === 'string') {
      const cleanLabel = normalizeLabel(updates.label);
      if (!cleanLabel) {
        return { ok: false, error: `مسمى ${singularLabel} لا يمكن أن يكون فارغاً.` };
      }
      const duplicate = items.find((item) => item.id !== id && isSameLabel(item.label, cleanLabel));
      if (duplicate) {
        return {
          ok: false,
          duplicate,
          error: `يوجد خيار آخر بنفس المسمى "${duplicate.label}".`,
        };
      }
      nextLabel = cleanLabel;
    }

    const updatedItem = { ...existing, ...updates, label: nextLabel } as T;
    setItems((prev) => prev.map((item) => (item.id === id ? updatedItem : item)));
    addAuditLog(`تعديل ${singularLabel}`, `تم تحديث ${singularLabel} إلى "${updatedItem.label}"`);
    return { ok: true, item: updatedItem };
  };

  const toggleItem = (id: string) => {
    const target = items.find((item) => item.id === id);
    if (!target) return;
    const nextState = !target.isActive;
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isActive: nextState } : item))
    );
    addAuditLog(
      `تغيير حالة ${singularLabel}`,
      `${nextState ? 'تفعيل' : 'تعطيل'} ${singularLabel}: ${target.label}`
    );
  };

  const deleteItem = (id: string): IntakeOptionActionResult<T> => {
    const target = items.find((item) => item.id === id);
    if (!target) {
      return { ok: false, error: `${singularLabel} المطلوب حذفه غير موجود.` };
    }
    if (target.origin === 'system') {
      return {
        ok: false,
        error: 'لا يمكن حذف خيارات النظام الأساسية؛ يمكنك تعطيلها مؤقتاً بدلاً من الحذف.',
      };
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
    addAuditLog(`حذف ${singularLabel}`, `تم حذف "${target.label}" من ${pluralLabel}`);
    return { ok: true, item: target };
  };

  return { addItem, updateItem, toggleItem, deleteItem };
}

export function useIntakeOptionsActions({
  needReasons,
  setNeedReasons,
  referralSources,
  setReferralSources,
  addAuditLog,
}: UseIntakeOptionsActionsParams) {
  const reasonCrud = createOptionCrud<NeedReasonConfig>({
    items: needReasons,
    setItems: setNeedReasons,
    idPrefix: 'nr',
    singularLabel: 'سبب الاحتياج',
    pluralLabel: 'أسباب الاحتياج',
    addAuditLog,
  });

  const referralCrud = createOptionCrud<ReferralSourceConfig>({
    items: referralSources,
    setItems: setReferralSources,
    idPrefix: 'ref',
    singularLabel: 'مصدر الترشيح',
    pluralLabel: 'مصادر الترشيح',
    addAuditLog,
  });

  return {
    addNeedReason: (data: { label: string; description?: string; origin?: OptionOrigin }) => {
      const cleanDesc = normalizeLabel(data.description || '');
      return reasonCrud.addItem(data.label, data.origin, cleanDesc ? { description: cleanDesc } : {});
    },
    updateNeedReason: (
      id: string,
      updates: Partial<Pick<NeedReasonConfig, 'label' | 'description' | 'isActive'>>
    ) => {
      const cleanDesc =
        updates.description !== undefined ? normalizeLabel(updates.description) || undefined : undefined;
      return reasonCrud.updateItem(id, {
        ...updates,
        ...(updates.description !== undefined ? { description: cleanDesc } : {}),
      });
    },
    toggleNeedReason: reasonCrud.toggleItem,
    deleteNeedReason: reasonCrud.deleteItem,
    addReferralSource: (data: { label: string; origin?: OptionOrigin }) =>
      referralCrud.addItem(data.label, data.origin),
    updateReferralSource: (
      id: string,
      updates: Partial<Pick<ReferralSourceConfig, 'label' | 'isActive'>>
    ) => referralCrud.updateItem(id, updates),
    toggleReferralSource: referralCrud.toggleItem,
    deleteReferralSource: referralCrud.deleteItem,
  };
}
