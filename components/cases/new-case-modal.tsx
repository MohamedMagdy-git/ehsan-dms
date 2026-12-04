'use client';

import React, { useMemo, useState } from 'react';
import { X, Save, ArrowLeft, AlertCircle } from 'lucide-react';
import { useApp } from '@/context/app-context';
import { useToast } from '@/context/toast-context';
import { ResearcherSelect } from '@/components/cases/researcher-select';
import { QuickOptionChips } from '@/components/cases/quick-option-chips';
import { QuickCaseBasicsFields } from '@/components/cases/quick-case-basics-fields';
import { SURVEY_TERM_LABELS } from '@/lib/survey-constants';
import { buildQuickCaseDraftPayload, normalizeQuickPhoneDigits } from '@/components/cases/quick-case-payload';

interface NewCaseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function NewCaseModalContent({ onClose }: { onClose: () => void }) {
  const { needReasons, referralSources, addNeedReason, addReferralSource, addCase, openFieldSurvey, researchers } = useApp();
  const { toast } = useToast();

  const activeNeedReasons = useMemo(() => needReasons.filter((r) => r.isActive), [needReasons]);
  const activeReferralSources = useMemo(() => referralSources.filter((s) => s.isActive), [referralSources]);

  const defaultResearcher = researchers[0] || SURVEY_TERM_LABELS.defaultManagerName;
  const defaultReferral = activeReferralSources[0]?.label || SURVEY_TERM_LABELS.defaultReferralMethod;

  const [fullName, setFullName] = useState('');
  const [nickname, setNickname] = useState('');
  const [phone, setPhone] = useState('');
  const [governorate, setGovernorate] = useState('القاهرة');
  const [district, setDistrict] = useState('بولاق الدكرور');
  const [selectedReasons, setSelectedReasons] = useState<string[]>(() =>
    activeNeedReasons.some((r) => r.label === 'فقراء')
      ? ['فقراء']
      : activeNeedReasons[0]
        ? [activeNeedReasons[0].label]
        : []
  );
  const [referralSource, setReferralSource] = useState(defaultReferral);
  const [assignedResearcher, setAssignedResearcher] = useState(defaultResearcher);
  const [errorMessage, setErrorMessage] = useState('');

  const handleToggleReason = (reasonLabel: string) => {
    setErrorMessage('');
    setSelectedReasons((prev) =>
      prev.includes(reasonLabel) ? prev.filter((r) => r !== reasonLabel) : [...prev, reasonLabel]
    );
  };

  const handlePersist = (startFieldSurvey: boolean) => {
    setErrorMessage('');
    const cleanName = fullName.trim();
    const cleanPhone = normalizeQuickPhoneDigits(phone);

    if (!cleanName) {
      setErrorMessage('من فضلك أدخل الاسم الرباعي لعائل الأسرة.');
      return;
    }
    if (!cleanPhone || cleanPhone.replace(/\D/g, '').length < 8) {
      setErrorMessage('من فضلك أدخل رقم محمول صحيحاً للتواصل.');
      return;
    }
    if (selectedReasons.length === 0) {
      setErrorMessage('من فضلك اختر سبباً واحداً للاحتياج على الأقل.');
      return;
    }

    const payload = buildQuickCaseDraftPayload({
      fullName: cleanName,
      nickname,
      phone: cleanPhone,
      governorate,
      district,
      needReasons: selectedReasons,
      referralSource: referralSource.trim() || defaultReferral,
      assignedResearcher: assignedResearcher.trim() || defaultResearcher,
    });

    const result = addCase(payload);
    if (!result.success) {
      setErrorMessage(result.error || 'تعذر تسجيل الحالة، يرجى المحاولة مرة أخرى.');
      return;
    }

    onClose();
    if (startFieldSurvey && result.caseId) {
      toast.success('تم فتح ملف الحالة وبدء البحث الميداني');
      openFieldSurvey(result.caseId);
    } else {
      toast.success('تم حفظ الحالة كمسودة بنجاح');
    }
  };

  return (
    <div
      className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 shadow-xl text-right"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="px-6 py-4 bg-white border-b border-slate-200 flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-base font-bold text-slate-800">تسجيل حالة جديدة</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            أدخل البيانات الأولية لفتح ملف الأسرة وتكليف الباحث الميداني
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label="إغلاق"
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
        {errorMessage && (
          <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <QuickCaseBasicsFields
          fullName={fullName}
          onFullNameChange={(val) => { setFullName(val); if (errorMessage) setErrorMessage(''); }}
          nickname={nickname}
          onNicknameChange={setNickname}
          phone={phone}
          onPhoneChange={(val) => { setPhone(val); if (errorMessage) setErrorMessage(''); }}
          governorate={governorate}
          district={district}
          onGovernorateChange={(nextGov, nextDistrict) => { setGovernorate(nextGov); if (nextDistrict !== undefined) setDistrict(nextDistrict); }}
          onDistrictChange={setDistrict}
        />

        <div className="pt-4 border-t border-slate-100 space-y-4">
          <QuickOptionChips
            label="أسباب الاحتياج"
            required
            helperText="اختيار متعدد"
            options={activeNeedReasons}
            selectedValues={selectedReasons}
            onToggle={handleToggleReason}
            addButtonLabel="سبب تاني"
            inputPlaceholder="اكتب سبب الاحتياج الجديد..."
            onQuickAdd={(newLabel) => {
              const res = addNeedReason({ label: newLabel, origin: 'field' });
              if (res.ok && res.item) {
                setSelectedReasons((prev) =>
                  prev.includes(res.item!.label) ? prev : [...prev, res.item!.label]
                );
                toast.success(`تمت إضافة "${res.item.label}" واختياره`);
              }
              return res;
            }}
          />

          <QuickOptionChips
            label="طريقة وصول الحالة / مصدر الترشيح"
            required
            helperText="اختيار واحد"
            options={activeReferralSources}
            selectedValues={referralSource ? [referralSource] : []}
            onToggle={(chosen) => setReferralSource(chosen)}
            addButtonLabel="مصدر آخر"
            inputPlaceholder="اكتب مصدر الترشيح الجديد..."
            onQuickAdd={(newLabel) => {
              const res = addReferralSource({ label: newLabel, origin: 'field' });
              if (res.ok && res.item) {
                setReferralSource(res.item.label);
                toast.success(`تمت إضافة "${res.item.label}" واختياره`);
              }
              return res;
            }}
          />

          <ResearcherSelect
            value={assignedResearcher}
            onChange={setAssignedResearcher}
            label="الباحث الميداني المكلف"
            labelClassName="text-slate-700"
          />
        </div>
      </div>

      <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-200 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="h-9 px-3 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-xl transition-colors cursor-pointer self-center sm:self-auto"
        >
          إلغاء
        </button>

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2">
          <button
            type="button"
            onClick={() => handlePersist(false)}
            className="h-10 px-4 inline-flex items-center justify-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
          >
            <Save size={14} className="text-slate-400 shrink-0" />
            <span>حفظ كمسودة</span>
          </button>

          <button
            type="button"
            onClick={() => handlePersist(true)}
            className="h-10 px-5 inline-flex items-center justify-center gap-1.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
          >
            <span>حفظ وبدء البحث الميداني</span>
            <ArrowLeft size={14} className="shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function NewCaseModal({ isOpen, onClose }: NewCaseModalProps) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200" dir="rtl" onClick={onClose}>
      <NewCaseModalContent onClose={onClose} />
    </div>
  );
}
