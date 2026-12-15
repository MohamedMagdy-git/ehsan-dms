'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertTriangle } from 'lucide-react';
import type { ResearcherProfile } from '@/types';
import {
  generateTemporaryPassword,
  getEffectiveResearcherPassword,
} from '@/lib/auth-credentials';
import { ResearcherIdentityFields } from './researcher-identity-fields';
import { ResearcherDistrictsPicker } from './researcher-districts-picker';
import { ResearcherCredentialsSection } from './researcher-credentials-section';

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

interface ResearcherFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingResearcher?: ResearcherProfile | null;
  existingNames: string[];
  onSubmit: (payload: ResearcherFormPayload) => void;
  mode?: ResearcherFormMode;
}

export function ResearcherFormModal({
  isOpen,
  onClose,
  editingResearcher,
  existingNames,
  onSubmit,
  mode = 'admin',
}: ResearcherFormModalProps) {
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

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!isOpen) return;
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
      setLoginPassword(getEffectiveResearcherPassword(editingResearcher));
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
  }, [isOpen, editingResearcher]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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
      setErrorMsg('يرجى كتابة رقم الموبايل للتواصل وتسجيل الدخول');
      return;
    }

    const trimmedPassword = loginPassword.trim();
    if (!isSelfProfileMode && trimmedPassword.length < 4) {
      setErrorMsg('يرجى تعيين كلمة مرور مؤقتة من 4 أحرف على الأقل');
      return;
    }

    const pendingDistrict = districtInput.trim();
    const finalDistricts = [...districts];
    if (pendingDistrict && !finalDistricts.includes(pendingDistrict)) {
      finalDistricts.push(pendingDistrict);
    }

    onSubmit({
      name: protectedName,
      roleTitle: protectedRoleTitle,
      phone: trimmedPhone,
      email: email.trim() || 'غير مسجل',
      assignedDistricts:
        finalDistricts.length > 0 ? finalDistricts : ['نطاق عام'],
      bio:
        bio.trim() ||
        'باحث ميداني معتمد لمتابعة الأسر المستحقة وتوثيق الزيارات الدورية في منظومة إحسان.',
      ...(!isSelfProfileMode
        ? {
            status,
            loginPassword: trimmedPassword,
          }
        : {}),
    });
  };

  const modalTitle = isSelfProfileMode
    ? 'تعديل بياناتي الميدانية'
    : isEditMode
    ? 'تعديل بيانات الباحث'
    : 'إضافة باحث ميداني جديد';

  const modalSubtitle = isSelfProfileMode
    ? 'يمكنك تحديث رقم التواصل ومناطق التغطية والنبذة التعريفية.'
    : isEditMode
    ? 'تحديث بيانات التواصل أو مناطق التغطية أو كلمة المرور المؤقتة مع حفظ كامل السجل.'
    : 'أدخل بيانات الباحث ليتمكن من تسجيل الدخول واستلام الحالات الميدانية.';

  const submitButtonLabel = isSelfProfileMode
    ? 'حفظ بياناتي'
    : isEditMode
    ? 'حفظ التعديلات'
    : 'إضافة الباحث';

  return createPortal(
    <div
      dir="rtl"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="researcher-form-modal-title"
    >
      <div className="bg-white w-full max-w-2xl rounded-2xl border border-slate-200/80 shadow-xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[88vh] flex flex-col overflow-hidden text-right my-auto">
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
            onClick={onClose}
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
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200/80 text-xs font-medium text-rose-700 flex items-center gap-2">
                <AlertTriangle size={14} className="text-rose-600 shrink-0" />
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
                  <span className="text-[11px] font-normal text-slate-400">(اختياري)</span>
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
                researcherName={name}
                phone={phone}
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
              onClick={onClose}
              className="h-10 px-4 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              {submitButtonLabel}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
