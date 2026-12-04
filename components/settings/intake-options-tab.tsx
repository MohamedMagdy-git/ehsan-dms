'use client';

import React, { useState } from 'react';
import { ListChecks, Share2, Sparkles } from 'lucide-react';
import { useApp } from '@/context/app-context';
import { useToast } from '@/context/toast-context';
import { IntakeOptionsSection } from '@/components/settings/intake-options-section';
import {
  IntakeOptionEditModal,
  EditableIntakeOptionTarget,
} from '@/components/settings/intake-option-edit-modal';

export function IntakeOptionsTab() {
  const {
    needReasons,
    addNeedReason,
    updateNeedReason,
    toggleNeedReason,
    deleteNeedReason,
    referralSources,
    addReferralSource,
    updateReferralSource,
    toggleReferralSource,
    deleteReferralSource,
  } = useApp();
  const { toast } = useToast();

  const [editTarget, setEditTarget] = useState<EditableIntakeOptionTarget | null>(null);

  const activeReasonsCount = needReasons.filter((r) => r.isActive).length;
  const activeReferralsCount = referralSources.filter((s) => s.isActive).length;
  const fieldAddedCount =
    needReasons.filter((r) => r.origin === 'field').length +
    referralSources.filter((s) => s.origin === 'field').length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base sm:text-lg font-bold text-slate-800">
          أسباب الاحتياج ومصادر الترشيح
        </h2>
        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
          تخصيص الخيارات الظاهرة للباحثين في نافذة تسجيل الحالة واستمارة البحث الميداني، مع مراجعة واعتماد ما يُضاف ميدانياً.
        </p>
      </div>

      {/* 3 Calm Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-white rounded-xl border border-slate-200/80 flex items-center justify-between gap-3">
          <div>
            <span className="text-xs text-slate-500 font-medium">أسباب الاحتياج</span>
            <div className="text-xl font-bold tabular-nums text-slate-900 mt-1">
              {needReasons.length}
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {activeReasonsCount} مفعّل للاختيار بالاستمارة
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-center text-[var(--brand-primary)] shrink-0">
            <ListChecks size={18} />
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200/80 flex items-center justify-between gap-3">
          <div>
            <span className="text-xs text-slate-500 font-medium">مصادر الترشيح</span>
            <div className="text-xl font-bold tabular-nums text-slate-900 mt-1">
              {referralSources.length}
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {activeReferralsCount} مصدر نشط للوصول
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-center text-slate-500 shrink-0">
            <Share2 size={18} />
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200/80 flex items-center justify-between gap-3">
          <div>
            <span className="text-xs text-slate-500 font-medium">إضافات ميدانية</span>
            <div className="text-xl font-bold tabular-nums text-slate-900 mt-1">
              {fieldAddedCount}
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              خيارات أضافها الباحثون أثناء التسجيل
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-center text-[var(--brand-primary)] shrink-0">
            <Sparkles size={18} />
          </div>
        </div>
      </div>

      {/* Need Reasons Section */}
      <IntakeOptionsSection
        title="قائمة أسباب الاحتياج"
        subtitle="تظهر كبطاقات اختيار متعدد في بداية تسجيل الحالة واستمارة البحث الميداني."
        inputPlaceholder="اكتب سبب احتياج جديد (مثال: سكن مهدد بالإخلاء)..."
        supportsDescription
        items={needReasons}
        onQuickAdd={({ label, description }) => {
          const res = addNeedReason({ label, description, origin: 'system' });
          if (res.ok && res.item) {
            toast.success(`تمت إضافة "${res.item.label}" لقائمة أسباب الاحتياج`);
          }
          return res;
        }}
        onEdit={(item) =>
          setEditTarget({
            kind: 'need_reason',
            id: item.id,
            label: item.label,
            description: item.description,
            origin: item.origin,
          })
        }
        onToggle={(item) => {
          toggleNeedReason(item.id);
          toast.info(`${item.isActive ? 'تم تعطيل' : 'تم تفعيل'} "${item.label}"`);
        }}
        onDelete={(item) => {
          const res = deleteNeedReason(item.id);
          if (!res.ok) {
            toast.error(res.error || 'تعذر حذف هذا الخيار');
            return;
          }
          toast.info(`تم حذف "${item.label}" من أسباب الاحتياج`);
        }}
      />

      {/* Referral Sources Section */}
      <IntakeOptionsSection
        title="مصادر الترشيح وطرق وصول الحالة"
        subtitle="تُحدد كيف وصلت الأسرة للمؤسسة (مسجد، متطوع، مبادرة مجتمعية، إلخ)."
        inputPlaceholder="اكتب مصدر ترشيح جديد (مثال: مستشفى حكومي / جمعية شريكة)..."
        items={referralSources}
        onQuickAdd={({ label }) => {
          const res = addReferralSource({ label, origin: 'system' });
          if (res.ok && res.item) {
            toast.success(`تمت إضافة "${res.item.label}" لقائمة مصادر الترشيح`);
          }
          return res;
        }}
        onEdit={(item) =>
          setEditTarget({
            kind: 'referral_source',
            id: item.id,
            label: item.label,
            origin: item.origin,
          })
        }
        onToggle={(item) => {
          toggleReferralSource(item.id);
          toast.info(`${item.isActive ? 'تم تعطيل' : 'تم تفعيل'} "${item.label}"`);
        }}
        onDelete={(item) => {
          const res = deleteReferralSource(item.id);
          if (!res.ok) {
            toast.error(res.error || 'تعذر حذف هذا الخيار');
            return;
          }
          toast.info(`تم حذف "${item.label}" من مصادر الترشيح`);
        }}
      />

      <IntakeOptionEditModal
        target={editTarget}
        onClose={() => setEditTarget(null)}
        onSave={({ label, description }) => {
          if (!editTarget) return { ok: false, error: 'عنصر غير محدد.' };
          if (editTarget.kind === 'need_reason') {
            const res = updateNeedReason(editTarget.id, { label, description });
            if (res.ok) toast.success(`تم تحديث "${label.trim()}" بنجاح`);
            return res;
          }
          const res = updateReferralSource(editTarget.id, { label });
          if (res.ok) toast.success(`تم تحديث "${label.trim()}" بنجاح`);
          return res;
        }}
      />
    </div>
  );
}
