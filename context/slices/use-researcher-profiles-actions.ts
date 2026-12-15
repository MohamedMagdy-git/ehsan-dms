import React, { useCallback } from 'react';
import type {
  BeneficiaryCase,
  CaseNote,
  CaseResearchReport,
  FieldVisit,
  ResearcherProfile,
} from '@/types';
import {
  computePasswordHash,
  generateTemporaryPassword,
} from '@/lib/auth-credentials';

export interface AddResearcherPayload {
  name: string;
  roleTitle: string;
  phone: string;
  email?: string;
  assignedDistricts: string[];
  bio?: string;
  status?: 'active' | 'inactive';
  loginPassword?: string;
  passwordHash?: string;
  passwordUpdatedAt?: string;
}

export type UpdateResearcherPayload = Partial<
  Pick<
    ResearcherProfile,
    | 'name'
    | 'roleTitle'
    | 'phone'
    | 'email'
    | 'assignedDistricts'
    | 'bio'
    | 'status'
    | 'loginPassword'
    | 'passwordHash'
    | 'passwordUpdatedAt'
  >
>;

interface UseResearcherProfilesActionsParams {
  researcherProfiles: ResearcherProfile[];
  setResearcherProfiles: React.Dispatch<React.SetStateAction<ResearcherProfile[]>>;
  setCases: React.Dispatch<React.SetStateAction<BeneficiaryCase[]>>;
  setVisits: React.Dispatch<React.SetStateAction<FieldVisit[]>>;
  setResearchReports: React.Dispatch<React.SetStateAction<CaseResearchReport[]>>;
  setCaseNotes: React.Dispatch<React.SetStateAction<CaseNote[]>>;
  addAuditLog: (action: string, details: string) => void;
}

export function useResearcherProfilesActions({
  researcherProfiles,
  setResearcherProfiles,
  setCases,
  setVisits,
  setResearchReports,
  setCaseNotes,
  addAuditLog,
}: UseResearcherProfilesActionsParams) {
  const attachComputedPasswordHash = useCallback(
    (researcherId: string, plainPassword: string) => {
      void computePasswordHash(researcherId, plainPassword).then((hash) => {
        setResearcherProfiles((prev) =>
          prev.map((r) =>
            r.id === researcherId && r.loginPassword === plainPassword
              ? { ...r, passwordHash: hash }
              : r
          )
        );
      });
    },
    [setResearcherProfiles]
  );

  const addResearcher = useCallback(
    (data: AddResearcherPayload): ResearcherProfile => {
      const trimmedName = data.name.trim();
      const existing = researcherProfiles.find(
        (r) => r.name.trim() === trimmedName
      );
      if (existing) {
        if (existing.status === 'inactive') {
          setResearcherProfiles((prev) =>
            prev.map((r) =>
              r.id === existing.id ? { ...r, status: 'active' } : r
            )
          );
          addAuditLog(
            'إعادة تفعيل باحث ميداني',
            `تم إعادة تفعيل حساب الباحث (${existing.name}) لإسناد الحالات الجديدة`
          );
        }
        return { ...existing, status: 'active' };
      }

      const cleanedDistricts = data.assignedDistricts
        .map((d) => d.trim())
        .filter(Boolean);

      const newId = `res-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      const today = new Date().toISOString().split('T')[0];
      const initialPassword =
        data.loginPassword?.trim() || generateTemporaryPassword(8);

      const newProfile: ResearcherProfile = {
        id: newId,
        name: trimmedName,
        roleTitle: data.roleTitle.trim() || 'باحث ميداني معتمد',
        phone: data.phone.trim() || 'غير مسجل',
        email: data.email?.trim() || 'غير مسجل',
        assignedDistricts:
          cleanedDistricts.length > 0 ? cleanedDistricts : ['نطاق عام'],
        joinedDate: today,
        totalVisitsConducted: 0,
        activeAssignedCasesCount: 0,
        pendingVisitsCount: 0,
        completionRate: 100,
        bio:
          data.bio?.trim() ||
          'باحث ميداني معتمد لمتابعة الأسر المستحقة وتوثيق الزيارات الدورية في منظومة إحسان.',
        status: data.status || 'active',
        loginPassword: initialPassword,
        passwordHash: data.passwordHash,
        passwordUpdatedAt: data.passwordUpdatedAt || today,
      };

      setResearcherProfiles((prev) => [...prev, newProfile]);
      if (!data.passwordHash) {
        attachComputedPasswordHash(newId, initialPassword);
      }

      addAuditLog(
        'إضافة باحث ميداني جديد',
        `تم تسجيل الباحث (${newProfile.name} — ${newProfile.roleTitle}) وتجهيز بيانات دخوله`
      );
      return newProfile;
    },
    [
      researcherProfiles,
      setResearcherProfiles,
      attachComputedPasswordHash,
      addAuditLog,
    ]
  );

  const updateResearcher = useCallback(
    (id: string, updates: UpdateResearcherPayload) => {
      const target = researcherProfiles.find((r) => r.id === id);
      if (!target) return;

      const oldName = target.name.trim();
      const nextName = updates.name ? updates.name.trim() : oldName;
      const nextPassword =
        updates.loginPassword !== undefined
          ? updates.loginPassword.trim()
          : undefined;
      const passwordChanged =
        Boolean(nextPassword) && nextPassword !== target.loginPassword;
      const today = new Date().toISOString().split('T')[0];

      setResearcherProfiles((prev) =>
        prev.map((r) => {
          if (r.id !== id) return r;
          const cleanedDistricts = updates.assignedDistricts
            ? updates.assignedDistricts.map((d) => d.trim()).filter(Boolean)
            : r.assignedDistricts;
          return {
            ...r,
            name: nextName || r.name,
            roleTitle:
              updates.roleTitle !== undefined
                ? updates.roleTitle.trim() || r.roleTitle
                : r.roleTitle,
            phone:
              updates.phone !== undefined
                ? updates.phone.trim() || 'غير مسجل'
                : r.phone,
            email:
              updates.email !== undefined
                ? updates.email.trim() || 'غير مسجل'
                : r.email,
            assignedDistricts:
              cleanedDistricts.length > 0 ? cleanedDistricts : r.assignedDistricts,
            bio:
              updates.bio !== undefined
                ? updates.bio.trim() || r.bio
                : r.bio,
            status: updates.status !== undefined ? updates.status : r.status,
            loginPassword: nextPassword ? nextPassword : r.loginPassword,
            passwordHash:
              updates.passwordHash !== undefined
                ? updates.passwordHash
                : passwordChanged
                ? undefined
                : r.passwordHash,
            passwordUpdatedAt: passwordChanged
              ? updates.passwordUpdatedAt || today
              : r.passwordUpdatedAt,
          };
        })
      );

      if (passwordChanged && nextPassword && !updates.passwordHash) {
        attachComputedPasswordHash(id, nextPassword);
      }

      if (nextName && nextName !== oldName) {
        setCases((prev) =>
          prev.map((c) =>
            c.assignedResearcher?.trim() === oldName || c.researcherId === id
              ? { ...c, assignedResearcher: nextName, researcherId: id }
              : c
          )
        );
        setVisits((prev) =>
          prev.map((v) =>
            v.researcherName?.trim() === oldName || v.researcherId === id
              ? { ...v, researcherName: nextName, researcherId: id }
              : v
          )
        );
        setResearchReports((prev) =>
          prev.map((rep) =>
            rep.researcherName?.trim() === oldName || rep.researcherId === id
              ? { ...rep, researcherName: nextName, researcherId: id }
              : rep
          )
        );
        setCaseNotes((prev) =>
          prev.map((note) =>
            note.authorName?.trim() === oldName
              ? { ...note, authorName: nextName }
              : note
          )
        );
      }

      addAuditLog(
        passwordChanged ? 'تحديث بيانات وكلمة مرور باحث' : 'تعديل بيانات باحث ميداني',
        passwordChanged
          ? `تم تحديث بيانات الباحث (${nextName}) وإعادة تعيين كلمة المرور المؤقتة بنجاح`
          : `تم تحديث بيانات الباحث (${nextName}) في سجل فريق البحث الميداني`
      );
    },
    [
      researcherProfiles,
      setResearcherProfiles,
      attachComputedPasswordHash,
      setCases,
      setVisits,
      setResearchReports,
      setCaseNotes,
      addAuditLog,
    ]
  );

  const toggleResearcherStatus = useCallback(
    (id: string) => {
      const target = researcherProfiles.find((r) => r.id === id);
      if (!target) return;
      const nextStatus: 'active' | 'inactive' =
        target.status === 'inactive' ? 'active' : 'inactive';

      setResearcherProfiles((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: nextStatus } : r))
      );

      addAuditLog(
        nextStatus === 'inactive'
          ? 'إيقاف حساب باحث ميداني'
          : 'إعادة تفعيل حساب باحث ميداني',
        nextStatus === 'inactive'
          ? `تم إيقاف حساب الباحث (${target.name}) عن الدخول وإسناد الحالات الجديدة مع الاحتفاظ بكامل السجل التاريخي`
          : `تم إعادة تفعيل حساب الباحث (${target.name}) وإتاحته في قوائم إسناد الحالات الجديدة`
      );
    },
    [researcherProfiles, setResearcherProfiles, addAuditLog]
  );

  const addCustomResearcher = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return '';
      addResearcher({
        name: trimmed,
        roleTitle: 'باحث ميداني معتمد',
        phone: 'غير مسجل',
        email: 'غير مسجل',
        assignedDistricts: ['نطاق عام'],
      });
      return trimmed;
    },
    [addResearcher]
  );

  return {
    addResearcher,
    updateResearcher,
    toggleResearcherStatus,
    addCustomResearcher,
  };
}
