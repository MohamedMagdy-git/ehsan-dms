import React, { useCallback } from 'react';
import type {
  BeneficiaryCase,
  CaseNote,
  CaseResearchReport,
  FieldVisit,
  ResearcherProfile,
} from '@/types';
import { computePasswordHash } from '@/lib/auth-credentials';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';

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

export interface ResearcherActionResult {
  success: boolean;
  researcher?: ResearcherProfile;
  error?: string;
}

interface UseResearcherProfilesActionsParams {
  researcherProfiles: ResearcherProfile[];
  setResearcherProfiles: React.Dispatch<React.SetStateAction<ResearcherProfile[]>>;
  setCases: React.Dispatch<React.SetStateAction<BeneficiaryCase[]>>;
  setVisits: React.Dispatch<React.SetStateAction<FieldVisit[]>>;
  setResearchReports: React.Dispatch<React.SetStateAction<CaseResearchReport[]>>;
  setCaseNotes: React.Dispatch<React.SetStateAction<CaseNote[]>>;
  addAuditLog: (action: string, details: string) => void;
  isDemoMode?: boolean;
  markResearcherSyncedInSnapshot?: (profile: ResearcherProfile) => void;
}

async function callAdminResearcherApi(
  path: string,
  method: 'POST' | 'PATCH',
  payload: Record<string, unknown>
): Promise<{ ok: true; researcher: ResearcherProfile } | { ok: false; error: string }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { ok: false, error: 'يتطلب إدارة حسابات الباحثين اتصالاً نشطاً بالإنترنت' };
  }
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return { ok: false, error: 'تعذر الاتصال بخدمة المصادقة، يرجى المحاولة لاحقاً' };
  }

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData.session?.access_token;
    if (!accessToken) {
      return { ok: false, error: 'جلسة الدخول غير صالحة، يرجى تسجيل الدخول مجدداً' };
    }

    const res = await fetch(path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload),
    });

    const data = (await res.json().catch(() => ({}))) as {
      researcher?: ResearcherProfile;
      error?: string;
    };

    if (!res.ok || !data.researcher) {
      return {
        ok: false,
        error: data.error || 'تعذر تنفيذ الإجراء على الخادم، يرجى المحاولة مرة أخرى',
      };
    }

    return { ok: true, researcher: data.researcher };
  } catch {
    return { ok: false, error: 'تعذر الاتصال بالخادم، تحقق من الإنترنت وحاول مرة أخرى' };
  }
}

export function useResearcherProfilesActions({
  researcherProfiles,
  setResearcherProfiles,
  setCases,
  setVisits,
  setResearchReports,
  setCaseNotes,
  addAuditLog,
  isDemoMode = true,
  markResearcherSyncedInSnapshot,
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

  const cascadeResearcherRename = useCallback(
    (id: string, oldName: string, nextName: string) => {
      if (!nextName || nextName === oldName) return;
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
          note.authorName?.trim() === oldName ? { ...note, authorName: nextName } : note
        )
      );
    },
    [setCases, setVisits, setResearchReports, setCaseNotes]
  );

  const addResearcher = useCallback(
    async (data: AddResearcherPayload): Promise<ResearcherActionResult> => {
      const trimmedName = data.name.trim();
      const cleanedDistricts = data.assignedDistricts.map((d) => d.trim()).filter(Boolean);

      if (!isDemoMode) {
        const res = await callAdminResearcherApi('/api/admin/researchers', 'POST', {
          name: trimmedName,
          email: data.email?.trim() || '',
          password: data.loginPassword?.trim() || '',
          phone: data.phone.trim() || 'غير مسجل',
          assignedDistricts: cleanedDistricts.length > 0 ? cleanedDistricts : ['نطاق عام'],
          roleTitle: data.roleTitle.trim() || 'باحث ميداني معتمد',
          bio: data.bio?.trim() || '',
          status: data.status || 'active',
        });
        if (!res.ok) return { success: false, error: res.error };

        markResearcherSyncedInSnapshot?.(res.researcher);
        setResearcherProfiles((prev) => [
          ...prev.filter((r) => r.id !== res.researcher.id),
          res.researcher,
        ]);
        addAuditLog(
          'إضافة باحث ميداني جديد',
          `تم تسجيل الباحث (${res.researcher.name} — ${res.researcher.roleTitle}) وإنشاء حساب الدخول بنجاح`
        );
        return { success: true, researcher: res.researcher };
      }

      const existing = researcherProfiles.find((r) => r.name.trim() === trimmedName);
      if (existing) {
        if (existing.status === 'inactive') {
          setResearcherProfiles((prev) =>
            prev.map((r) => (r.id === existing.id ? { ...r, status: 'active' } : r))
          );
          addAuditLog(
            'إعادة تفعيل باحث ميداني',
            `تم إعادة تفعيل حساب الباحث (${existing.name}) لإسناد الحالات الجديدة`
          );
        }
        return { success: true, researcher: { ...existing, status: 'active' } };
      }

      const newId = `res-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      const today = new Date().toISOString().split('T')[0];
      const initialPassword = data.loginPassword?.trim() || undefined;

      const newProfile: ResearcherProfile = {
        id: newId,
        name: trimmedName,
        roleTitle: data.roleTitle.trim() || 'باحث ميداني معتمد',
        phone: data.phone.trim() || 'غير مسجل',
        email: data.email?.trim() || 'غير مسجل',
        assignedDistricts: cleanedDistricts.length > 0 ? cleanedDistricts : ['نطاق عام'],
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
        passwordUpdatedAt: initialPassword
          ? data.passwordUpdatedAt || today
          : data.passwordUpdatedAt,
      };

      setResearcherProfiles((prev) => [...prev, newProfile]);
      if (initialPassword && !data.passwordHash) {
        attachComputedPasswordHash(newId, initialPassword);
      }
      addAuditLog(
        'إضافة باحث ميداني جديد',
        `تم تسجيل الباحث (${newProfile.name} — ${newProfile.roleTitle}) في فريق البحث الميداني`
      );
      return { success: true, researcher: newProfile };
    },
    [
      isDemoMode,
      researcherProfiles,
      setResearcherProfiles,
      markResearcherSyncedInSnapshot,
      attachComputedPasswordHash,
      addAuditLog,
    ]
  );

  const updateResearcher = useCallback(
    async (
      id: string,
      updates: UpdateResearcherPayload,
      options?: { skipAdminApi?: boolean }
    ): Promise<ResearcherActionResult> => {
      const target = researcherProfiles.find((r) => r.id === id);
      if (!target) return { success: false, error: 'تعذر العثور على ملف الباحث' };

      const oldName = target.name.trim();
      const nextName = updates.name ? updates.name.trim() : oldName;
      const nextPassword =
        updates.loginPassword !== undefined ? updates.loginPassword.trim() : undefined;

      if (!isDemoMode && !options?.skipAdminApi) {
        const res = await callAdminResearcherApi(
          `/api/admin/researchers/${encodeURIComponent(id)}`,
          'PATCH',
          {
            ...(updates.name !== undefined ? { name: nextName } : {}),
            ...(updates.roleTitle !== undefined ? { roleTitle: updates.roleTitle.trim() } : {}),
            ...(updates.phone !== undefined ? { phone: updates.phone.trim() } : {}),
            ...(updates.email !== undefined ? { email: updates.email.trim() } : {}),
            ...(updates.assignedDistricts !== undefined
              ? { assignedDistricts: updates.assignedDistricts }
              : {}),
            ...(updates.bio !== undefined ? { bio: updates.bio.trim() } : {}),
            ...(updates.status !== undefined ? { status: updates.status } : {}),
            ...(nextPassword ? { password: nextPassword } : {}),
          }
        );
        if (!res.ok) return { success: false, error: res.error };

        markResearcherSyncedInSnapshot?.(res.researcher);
        setResearcherProfiles((prev) =>
          prev.map((r) => (r.id === id ? res.researcher : r))
        );
        cascadeResearcherRename(id, oldName, res.researcher.name.trim());
        addAuditLog(
          nextPassword ? 'تحديث بيانات وكلمة مرور باحث' : 'تعديل بيانات باحث ميداني',
          nextPassword
            ? `تم تحديث بيانات الباحث (${res.researcher.name}) وكلمة المرور بنجاح`
            : `تم تحديث بيانات الباحث (${res.researcher.name}) في سجل فريق البحث الميداني`
        );
        return { success: true, researcher: res.researcher };
      }

      const passwordChanged = Boolean(nextPassword) && nextPassword !== target.loginPassword;
      const today = new Date().toISOString().split('T')[0];
      let updatedProfile: ResearcherProfile = target;

      setResearcherProfiles((prev) =>
        prev.map((r) => {
          if (r.id !== id) return r;
          const cleanedDistricts = updates.assignedDistricts
            ? updates.assignedDistricts.map((d) => d.trim()).filter(Boolean)
            : r.assignedDistricts;
          updatedProfile = {
            ...r,
            name: nextName || r.name,
            roleTitle:
              updates.roleTitle !== undefined
                ? updates.roleTitle.trim() || r.roleTitle
                : r.roleTitle,
            phone:
              updates.phone !== undefined ? updates.phone.trim() || 'غير مسجل' : r.phone,
            email:
              updates.email !== undefined ? updates.email.trim() || 'غير مسجل' : r.email,
            assignedDistricts:
              cleanedDistricts.length > 0 ? cleanedDistricts : r.assignedDistricts,
            bio: updates.bio !== undefined ? updates.bio.trim() || r.bio : r.bio,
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
          return updatedProfile;
        })
      );

      if (passwordChanged && nextPassword && !updates.passwordHash) {
        attachComputedPasswordHash(id, nextPassword);
      }
      cascadeResearcherRename(id, oldName, nextName);

      addAuditLog(
        passwordChanged ? 'تحديث بيانات وكلمة مرور باحث' : 'تعديل بيانات باحث ميداني',
        passwordChanged
          ? `تم تحديث بيانات الباحث (${nextName}) وكلمة المرور بنجاح`
          : `تم تحديث بيانات الباحث (${nextName}) في سجل فريق البحث الميداني`
      );
      return { success: true, researcher: updatedProfile };
    },
    [
      isDemoMode,
      researcherProfiles,
      setResearcherProfiles,
      markResearcherSyncedInSnapshot,
      attachComputedPasswordHash,
      cascadeResearcherRename,
      addAuditLog,
    ]
  );

  const toggleResearcherStatus = useCallback(
    async (id: string): Promise<ResearcherActionResult> => {
      const target = researcherProfiles.find((r) => r.id === id);
      if (!target) return { success: false, error: 'تعذر العثور على ملف الباحث' };
      const nextStatus: 'active' | 'inactive' =
        target.status === 'inactive' ? 'active' : 'inactive';

      if (!isDemoMode) {
        const res = await callAdminResearcherApi(
          `/api/admin/researchers/${encodeURIComponent(id)}`,
          'PATCH',
          { status: nextStatus }
        );
        if (!res.ok) return { success: false, error: res.error };

        markResearcherSyncedInSnapshot?.(res.researcher);
        setResearcherProfiles((prev) =>
          prev.map((r) => (r.id === id ? res.researcher : r))
        );
        addAuditLog(
          nextStatus === 'inactive' ? 'إيقاف حساب باحث ميداني' : 'إعادة تفعيل حساب باحث ميداني',
          nextStatus === 'inactive'
            ? `تم إيقاف حساب الباحث (${res.researcher.name}) عن الدخول وإسناد الحالات الجديدة مع الاحتفاظ بكامل السجل التاريخي`
            : `تم إعادة تفعيل حساب الباحث (${res.researcher.name}) وإتاحته في قوائم إسناد الحالات الجديدة`
        );
        return { success: true, researcher: res.researcher };
      }

      const nextProfile: ResearcherProfile = { ...target, status: nextStatus };
      setResearcherProfiles((prev) => prev.map((r) => (r.id === id ? nextProfile : r)));
      addAuditLog(
        nextStatus === 'inactive' ? 'إيقاف حساب باحث ميداني' : 'إعادة تفعيل حساب باحث ميداني',
        nextStatus === 'inactive'
          ? `تم إيقاف حساب الباحث (${target.name}) عن الدخول وإسناد الحالات الجديدة مع الاحتفاظ بكامل السجل التاريخي`
          : `تم إعادة تفعيل حساب الباحث (${target.name}) وإتاحته في قوائم إسناد الحالات الجديدة`
      );
      return { success: true, researcher: nextProfile };
    },
    [
      isDemoMode,
      researcherProfiles,
      setResearcherProfiles,
      markResearcherSyncedInSnapshot,
      addAuditLog,
    ]
  );

  const addCustomResearcher = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return '';
      const existing = researcherProfiles.find((r) => r.name.trim() === trimmed);
      if (existing) return trimmed;
      const today = new Date().toISOString().split('T')[0];
      const newProfile: ResearcherProfile = {
        id: `res-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        name: trimmed,
        roleTitle: 'باحث ميداني معتمد',
        phone: 'غير مسجل',
        email: 'غير مسجل',
        assignedDistricts: ['نطاق عام'],
        joinedDate: today,
        totalVisitsConducted: 0,
        activeAssignedCasesCount: 0,
        pendingVisitsCount: 0,
        completionRate: 100,
        bio: 'باحث ميداني معتمد لمتابعة الأسر المستحقة وتوثيق الزيارات الدورية في منظومة إحسان.',
        status: 'active',
      };
      setResearcherProfiles((prev) => [...prev, newProfile]);
      return trimmed;
    },
    [researcherProfiles, setResearcherProfiles]
  );

  return {
    addResearcher,
    updateResearcher,
    toggleResearcherStatus,
    addCustomResearcher,
  };
}
