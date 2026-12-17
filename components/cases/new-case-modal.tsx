'use client';

import React, { useMemo, useState } from 'react';
import { X, Save, ArrowLeft, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useApp } from '@/context/app-context';
import { useToast } from '@/context/toast-context';
import { ResearcherSelect } from '@/components/cases/researcher-select';
import { QuickOptionChips } from '@/components/cases/quick-option-chips';
import { QuickCaseBasicsFields } from '@/components/cases/quick-case-basics-fields';
import { CORE_NEED_REASON_OPTIONS, SURVEY_TERM_LABELS } from '@/lib/survey-constants';
import { buildQuickCaseDraftPayload, normalizeQuickPhoneDigits } from '@/components/cases/quick-case-payload';
import { ModalPortal } from '@/components/ui/modal-portal';

interface NewCaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultResearcherName?: string | null;
}

function NewCaseModalContent({
  onClose,
  defaultResearcherName,
}: {
  onClose: () => void;
  defaultResearcherName?: string | null;
}) {
  const { needReasons, referralSources, addReferralSource, addCase, openFieldSurvey, researchers } = useApp();
  const { toast } = useToast();

  const activeNeedReasons = useMemo(() => {
    const allowed = new Set<string>(CORE_NEED_REASON_OPTIONS.map((o) => o.label));
    const filtered = needReasons.filter((r) => r.isActive && allowed.has(r.label));
    return filtered.length > 0
      ? filtered
      : CORE_NEED_REASON_OPTIONS.map((o, i) => ({ id: `nr-sys-${i + 1}`, label: o.label }));
  }, [needReasons]);
  const activeReferralSources = useMemo(() => referralSources.filter((s) => s.isActive), [referralSources]);

  const defaultResearcher =
    defaultResearcherName?.trim() || researchers[0] || SURVEY_TERM_LABELS.defaultManagerName;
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
  const [createdCase, setCreatedCase] = useState<{
    caseId: string;
    caseCode: string;
    fullName: string;
    assignedResearcher: string;
  } | null>(null);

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

    const resolvedResearcher = assignedResearcher.trim() || defaultResearcher;
    const payload = buildQuickCaseDraftPayload({
      fullName: cleanName,
      nickname,
      phone: cleanPhone,
      governorate,
      district,
      needReasons: selectedReasons,
      referralSource: referralSource.trim() || defaultReferral,
      assignedResearcher: resolvedResearcher,
    });

    const result = addCase(payload);
    if (!result.success) {
      setErrorMessage(result.error || 'تعذر تسجيل الحالة، يرجى المحاولة مرة أخرى.');
      return;
    }

    if (startFieldSurvey && result.caseId) {
      onClose();
      toast.success('تم فتح ملف الحالة وبدء البحث الميداني');
      openFieldSurvey(result.caseId);
    } else if (result.caseId) {
      setCreatedCase({
        caseId: result.caseId,
        caseCode: result.caseCode || '',
        fullName: cleanName,
        assignedResearcher: resolvedResearcher,
      });
    } else {
      onClose();
    }
  };

  if (createdCase) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-case-confirmed-title"
        className="bg-white rounded-3xl w-full max-w-md border border-slate-200/80 p-6 relative overflow-hidden text-center animate-in fade-in duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_top,rgba(0,87,86,0.14)_0%,rgba(0,87,86,0.04)_48%,transparent_75%)]"
        />

        <div className="relative z-10 mx-auto w-14 h-14 rounded-2xl bg-[#005756]/10 text-[#005756] flex items-center justify-center mb-4">
          <CheckCircle2 size={28} />
        </div>

        <h2
          id="new-case-confirmed-title"
          className="relative z-10 text-base font-bold text-slate-900 tracking-tight mb-3"
        >
          تم تسجيل الحالة وإسنادها بنجاح
        </h2>

        <div className="relative z-10 p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-right space-y-2 text-xs mb-3.5">
          {createdCase.caseCode && (
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80">
              <span className="text-slate-500">كود الحالة</span>
              <span className="font-bold text-[#005756] tabular-nums" dir="ltr">
                {createdCase.caseCode}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80">
            <span className="text-slate-500 shrink-0">اسم رب الأسرة</span>
            <span className="font-semibold text-slate-900 truncate">
              {createdCase.fullName}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500 shrink-0">الباحث المكلف</span>
            <span className="font-semibold text-slate-800 truncate">
              {createdCase.assignedResearcher}
            </span>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-600 leading-relaxed mb-5 px-1">
          تم إرسال الملف إلى تطبيق الباحث الميداني كمسودة بحث لاستكمال الزيارة، ويمكنك أيضاً بدء الزيارة وملء الاستمارة بنفسك الآن.
        </p>

        <div className="relative z-10 space-y-2.5">
          <button
            type="button"
            onClick={onClose}
            className="w-full h-11 rounded-2xl bg-[#005756] hover:bg-[#004746] text-white text-xs font-bold transition-colors flex items-center justify-center cursor-pointer"
          >
            إغلاق والعودة للسجل
          </button>

          <button
            type="button"
            onClick={() => {
              const targetCaseId = createdCase.caseId;
              onClose();
              openFieldSurvey(targetCaseId);
            }}
            className="w-full h-11 rounded-2xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>بدء الزيارة وملء الاستمارة الآن</span>
            <ArrowLeft size={14} className="text-slate-400 shrink-0" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 text-right"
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
          <div className="p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 font-medium flex items-center gap-2">
            <AlertCircle size={15} className="text-[#005756] shrink-0" />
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

          <div>
            <ResearcherSelect
              value={assignedResearcher}
              onChange={setAssignedResearcher}
              label="الباحث الميداني المكلف"
              labelClassName="text-slate-700"
            />
            <p className="text-xs text-slate-500 mt-1.5">
              تُرسل الحالة فوراً إلى تطبيق الباحث المختار كمسودة بحث لاستكمال الزيارة الميدانية
            </p>
          </div>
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
            onClick={() => handlePersist(true)}
            className="h-10 px-4 inline-flex items-center justify-center gap-1.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
          >
            <span>حفظ وملء الاستمارة الآن</span>
            <ArrowLeft size={14} className="text-slate-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => handlePersist(false)}
            className="h-10 px-5 inline-flex items-center justify-center gap-1.5 bg-[#005756] hover:bg-[#004746] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
          >
            <Save size={14} className="shrink-0" />
            <span>حفظ وإسناد للباحث</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function NewCaseModal({ isOpen, onClose, defaultResearcherName }: NewCaseModalProps) {
  if (!isOpen) return null;
  return (
    <ModalPortal>
      <div className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200" dir="rtl" onClick={onClose}>
        <NewCaseModalContent onClose={onClose} defaultResearcherName={defaultResearcherName} />
      </div>
    </ModalPortal>
  );
}
