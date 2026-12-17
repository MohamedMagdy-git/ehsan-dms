'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertTriangle, Loader2 } from 'lucide-react';
import type { ResearcherProfile } from '@/types';
import { useAuth } from '@/context/auth-context';
import {
  generateTemporaryPassword,
  getEffectiveResearcherPassword,
} from '@/lib/auth-credentials';
import { ResearcherIdentityFields } from './researcher-identity-fields';
import { ResearcherDistrictsPicker } from './researcher-districts-picker';
import { ResearcherCredentialsSection } from './researcher-credentials-section';
import { ResearcherCreatedConfirm } from './researcher-created-confirm';

export { ResearcherDeactivateModal } from './researcher-deactivate-modal';

export type ResearcherFormMode = 'admin' | 'self-profile';

export interface ResearcherFormPayload {
  name: string;
  roleTitle: string;
  phone: string;
  email: string;
  assignedDistricts: string[];
  bio: string;
  status?: 'active' | 'inactive';
  loginPassword?: string;
}

export type ResearcherFormSubmitResult =
  | string
  | null
  | void
  | { error?: string | null; createdResearcher?: ResearcherProfile };

interface ResearcherFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingResearcher?: ResearcherProfile | null;
  existingNames: string[];
  onSubmit: (
    payload: ResearcherFormPayload
  ) => ResearcherFormSubmitResult | Promise<ResearcherFormSubmitResult>;
  onViewCreatedResearcher?: (researcherId: string) => void;
  mode?: ResearcherFormMode;
}

export function ResearcherFormModal({
  isOpen,
  onClose,
  editingResearcher,
  existingNames,
  onSubmit,
  onViewCreatedResearcher,
  mode = 'admin',
}: ResearcherFormModalProps) {
  const { isDemoMode } = useAuth();
  const isEditMode = Boolean(editingResearcher);
  const isSelfProfileMode = mode === 'self-profile';

  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState('باحث ميداني معتمد');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [districts, setDistricts] = useState<string[]>([]);
  const [districtInput, setDistrictInput] = useState('');
  const [bio, setBio] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdAccount, setCreatedAccount] = useState<{
    researcher: ResearcherProfile;
    email: string;
    password: string;
  } | null>(null);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!isOpen) return;
    setCreatedAccount(null);
    if (editingResearcher) {
      setName(editingResearcher.name || '');
      setRoleTitle(editingResearcher.roleTitle || 'باحث ميداني معتمد');
      setPhone(
        editingResearcher.phone === 'غير مسجل' ? '' : editingResearcher.phone || ''
      );
      setEmail(
        editingResearcher.email === 'غير مسجل' ? '' : editingResearcher.email || ''
      );
      setDistricts(
        editingResearcher.assignedDistricts?.filter(
          (d) => d && d !== 'نطاق عام'
        ) || []
      );
      setDistrictInput('');
      setBio(editingResearcher.bio || '');
      setLoginPassword(
        isDemoMode ? getEffectiveResearcherPassword(editingResearcher) : ''
      );
      setStatus(editingResearcher.status === 'inactive' ? 'inactive' : 'active');
      setErrorMsg(null);
    } else {
      setName('');
      setRoleTitle('باحث ميداني معتمد');
      setPhone('');
      setEmail('');
      setDistricts([]);
      setDistrictInput('');
      setBio('');
      setLoginPassword(generateTemporaryPassword(8));
      setStatus('active');
      setErrorMsg(null);
    }
  }, [isOpen, editingResearcher, isDemoMode]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCreatedAccount(null);
        setLoginPassword('');
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const handleCloseModal = () => {
    setCreatedAccount(null);
    setLoginPassword('');
    onClose();
  };

  const handleViewCreatedProfile = () => {
    const targetId = createdAccount?.researcher.id;
    setCreatedAccount(null);
    setLoginPassword('');
    if (targetId && onViewCreatedResearcher) {
      onViewCreatedResearcher(targetId);
    } else {
      onClose();
    }
  };

  const handleAddDistrict = (valueToAdd?: string) => {
    const raw = (valueToAdd ?? districtInput).trim();
    if (!raw) return;
    const parts = raw
      .split(/[،,]/)
      .map((p) => p.trim())
      .filter(Boolean);
    setDistricts((prev) => {
      const next = [...prev];
      parts.forEach((p) => {
        if (!next.includes(p)) {
          next.push(p);
        }
      });
      return next;
    });
    if (valueToAdd === undefined) {
      setDistrictInput('');
    }
  };

  const handleRemoveDistrict = (target: string) => {
    setDistricts((prev) => prev.filter((d) => d !== target));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);

    const protectedName =
      isSelfProfileMode && editingResearcher
        ? editingResearcher.name.trim()
        : name.trim();
    const protectedRoleTitle =
      isSelfProfileMode && editingResearcher
        ? editingResearcher.roleTitle.trim() || 'باحث ميداني معتمد'
        : roleTitle.trim() || 'باحث ميداني معتمد';

    if (!protectedName) {
      setErrorMsg('يرجى كتابة اسم الباحث ثلاثي أو باللقب المعتمد');
      return;
    }

    if (!isSelfProfileMode) {
      const isDuplicate = existingNames.some(
        (n) =>
          n.trim() === protectedName &&
          (!editingResearcher || editingResearcher.name.trim() !== protectedName)
      );
      if (isDuplicate) {
        setErrorMsg('هذا الاسم مسجل بالفعل ضمن فريق البحث الميداني');
        return;
      }
    }

    const trimmedPhone = phone.trim();
    if (!trimmedPhone) {
      setErrorMsg('يرجى كتابة رقم الموبايل للتواصل');
      return;
    }

    const trimmedEmail = email.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!isDemoMode && !isSelfProfileMode) {
      if (!trimmedEmail || !emailPattern.test(trimmedEmail)) {
        setErrorMsg('يرجى إدخال بريد إلكتروني صحيح للباحث');
        return;
      }
    } else if (trimmedEmail && !emailPattern.test(trimmedEmail)) {
      setErrorMsg('يرجى إدخال صيغة بريد إلكتروني صحيحة');
      return;
    }

    const trimmedPassword = loginPassword.trim();
    const minPasswordLength = isDemoMode ? 4 : 6;
    const isPasswordRequired = !isSelfProfileMode && (isDemoMode || !isEditMode);
    if (isPasswordRequired && trimmedPassword.length < minPasswordLength) {
      setErrorMsg(`يرجى تعيين كلمة مرور من ${minPasswordLength} أحرف على الأقل`);
      return;
    }
    if (!isSelfProfileMode && !isPasswordRequired && trimmedPassword.length > 0 && trimmedPassword.length < minPasswordLength) {
      setErrorMsg(`يرجى تعيين كلمة مرور من ${minPasswordLength} أحرف على الأقل`);
      return;
    }

    const pendingDistrict = districtInput.trim();
    const finalDistricts = [...districts];
    if (pendingDistrict && !finalDistricts.includes(pendingDistrict)) {
      finalDistricts.push(pendingDistrict);
    }

    setIsSubmitting(true);
    try {
      const submitResult = await onSubmit({
        name: protectedName,
        roleTitle: protectedRoleTitle,
        phone: trimmedPhone,
        email: trimmedEmail || 'غير مسجل',
        assignedDistricts:
          finalDistricts.length > 0 ? finalDistricts : ['نطاق عام'],
        bio:
          bio.trim() ||
          'باحث ميداني معتمد لمتابعة الأسر المستحقة وتوثيق الزيارات الدورية في منظومة إحسان.',
        ...(!isSelfProfileMode
          ? {
              status,
              ...(trimmedPassword.length > 0 ? { loginPassword: trimmedPassword } : {}),
            }
          : {}),
      });
      if (typeof submitResult === 'string' && submitResult.trim()) {
        setErrorMsg(submitResult.trim());
      } else if (submitResult && typeof submitResult === 'object') {
        if (submitResult.error?.trim()) {
          setErrorMsg(submitResult.error.trim());
        } else if (!isEditMode && submitResult.createdResearcher) {
          setCreatedAccount({
            researcher: submitResult.createdResearcher,
            email: trimmedEmail || submitResult.createdResearcher.email || 'غير مسجل',
            password: trimmedPassword,
          });
          setLoginPassword('');
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalTitle = isSelfProfileMode
    ? 'تعديل بياناتي الميدانية'
    : isEditMode
    ? 'تعديل بيانات الباحث'
    : 'إضافة باحث ميداني جديد';

  const modalSubtitle = isSelfProfileMode
    ? 'يمكنك تحديث رقم التواصل ومناطق التغطية والنبذة التعريفية.'
    : isEditMode
    ? 'تحديث بيانات التواصل أو مناطق التغطية أو كلمة المرور مع حفظ كامل السجل.'
    : 'أدخل بيانات الباحث لتسجيله ضمن فريق البحث الميداني.';

  const submitButtonLabel = isSelfProfileMode
    ? 'حفظ بياناتي'
    : isEditMode
    ? 'حفظ التعديلات'
    : 'إضافة الباحث';

  return createPortal(
    <div
      dir="rtl"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleCloseModal();
      }}
      className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="researcher-form-modal-title"
    >
      {createdAccount ? (
        <ResearcherCreatedConfirm
          researcher={createdAccount.researcher}
          email={createdAccount.email}
          password={createdAccount.password}
          onViewProfile={handleViewCreatedProfile}
          onClose={handleCloseModal}
        />
      ) : (
        <div className="bg-white w-full max-w-2xl rounded-2xl border border-slate-200/80 max-h-[calc(100dvh-1.5rem)] sm:max-h-[88vh] flex flex-col overflow-hidden text-right my-auto">
          <div className="px-5 sm:px-6 py-4 bg-slate-50/80 border-b border-slate-200/80 flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <h3
                id="researcher-form-modal-title"
                className="text-base sm:text-lg font-bold text-slate-900 leading-tight"
              >
                {modalTitle}
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {modalSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCloseModal}
              aria-label="إغلاق النافذة"
              className="w-9 h-9 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X size={18} />
            </button>
          </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col flex-1 min-h-0 overflow-hidden"
        >
          <div className="p-5 sm:p-6 space-y-4 overflow-y-auto overscroll-contain flex-1">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-300 text-xs font-medium text-slate-800 flex items-center gap-2">
                <AlertTriangle size={14} className="text-[#005756] shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <ResearcherIdentityFields
              isSelfProfileMode={isSelfProfileMode}
              editingResearcher={editingResearcher}
              name={name}
              roleTitle={roleTitle}
              onNameChange={setName}
              onRoleTitleChange={setRoleTitle}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="researcher-phone-input"
                  className="block text-xs font-semibold text-slate-700"
                >
                  رقم الموبايل <span className="text-slate-400">*</span>
                </label>
                <input
                  id="researcher-phone-input"
                  type="tel"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01012345678"
                  className="w-full h-10 px-3 bg-white border border-slate-200/80 rounded-xl text-xs text-slate-900 text-right placeholder:text-slate-400 tabular-nums focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:border-[var(--brand-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="researcher-email-input"
                  className="block text-xs font-semibold text-slate-700"
                >
                  البريد الإلكتروني{' '}
                  {!isDemoMode && !isSelfProfileMode ? (
                    <span className="text-slate-400">*</span>
                  ) : (
                    <span className="text-[11px] font-normal text-slate-400">(اختياري)</span>
                  )}
                </label>
                <input
                  id="researcher-email-input"
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@ehsan-initiative.org"
                  className="w-full h-10 px-3 bg-white border border-slate-200/80 rounded-xl text-xs text-slate-900 text-right placeholder:text-slate-400 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:border-[var(--brand-primary)]"
                />
              </div>
            </div>

            {!isSelfProfileMode && (
              <ResearcherCredentialsSection
                isEditMode={isEditMode}
                isDemoMode={isDemoMode}
                researcherName={name}
                email={email}
                loginPassword={loginPassword}
                status={status}
                passwordUpdatedAt={editingResearcher?.passwordUpdatedAt}
                onChangePassword={setLoginPassword}
                onChangeStatus={setStatus}
              />
            )}

            <ResearcherDistrictsPicker
              districts={districts}
              districtInput={districtInput}
              isSelfProfileMode={isSelfProfileMode}
              onDistrictInputChange={setDistrictInput}
              onAddDistrict={handleAddDistrict}
              onRemoveDistrict={handleRemoveDistrict}
            />

            <div className="space-y-1.5">
              <label
                htmlFor="researcher-bio-input"
                className="block text-xs font-semibold text-slate-700"
              >
                {isSelfProfileMode
                  ? 'نبذة تعريفية عن تخصصك وخبرتك الميدانية'
                  : 'نبذة مختصرة عن تخصص الباحث'}
              </label>
              <textarea
                id="researcher-bio-input"
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="مثال: متطوع متخصص في المعاينات الميدانية ومتابعة الأسر الأولى بالرعاية..."
                className="w-full p-3 bg-white border border-slate-200/80 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 leading-relaxed focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:border-[var(--brand-primary)] resize-none"
              />
            </div>
          </div>

          <div className="px-5 sm:px-6 py-3.5 bg-slate-50/70 border-t border-slate-200/80 flex items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleCloseModal}
              className="h-10 px-4 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 px-5 rounded-xl bg-[#005756] hover:bg-[#004746] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {isSubmitting && <Loader2 size={14} className="animate-spin shrink-0" />}
              <span>{isSubmitting ? 'جاري الحفظ...' : submitButtonLabel}</span>
            </button>
          </div>
        </form>
      </div>
      )}
    </div>,
    document.body
  );
}
