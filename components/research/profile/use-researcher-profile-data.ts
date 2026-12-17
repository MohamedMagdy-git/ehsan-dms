'use client';

import { useState, useMemo, useCallback } from 'react';
import { useApp } from '@/context/app-context';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/context/toast-context';
import { getDataUpdateIntervalDays } from '@/services/scoring-engine';
import type { BeneficiaryCase, ResearcherProfile } from '@/types';
import type {
  ResearcherFormPayload,
  ResearcherFormSubmitResult,
} from '@/components/research/researcher-form-modal';
import {
  buildUnifiedFieldReports,
  buildUnifiedResearcherProfiles,
  computeTotalVisitsCount,
  type CaseQuickFilter,
  type ProfileTab,
  type ResearcherStatusFilter,
} from './researcher-profile-helpers';
import {
  checkResearcherCaseOverdue,
  computeResearcherStats,
  filterResearcherCases,
  filterResearcherOptionsByStatus,
  filterResearcherReports,
  resolveCurrentResearcher,
} from './researcher-profile-filters';

export function useResearcherProfileData() {
  const { user: authUser, isDemoMode } = useAuth();
  const {
    cases,
    visits,
    researchReports,
    scoringConfig,
    setSelectedCaseId,
    openNewCaseModal,
    openFieldSurvey,
    currentUserRole,
    currentSessionProfile,
    researchers,
    researcherProfiles,
    addResearcher,
    updateResearcher,
    toggleResearcherStatus,
  } = useApp();
  const { toast } = useToast();

  const [adminSelectedResearcherId, setAdminSelectedResearcherId] = useState<string>(
    () => researcherProfiles[0]?.id || ''
  );
  const [statusFilter, setStatusFilter] = useState<ResearcherStatusFilter>('all');
  const [activeTab, setActiveTab] = useState<ProfileTab>('cases');
  const [searchQuery, setSearchQuery] = useState('');
  const [caseFilter, setCaseFilter] = useState<CaseQuickFilter>('all');
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingResearcher, setEditingResearcher] = useState<ResearcherProfile | null>(null);
  const [isDeactivateModalOpen, setIsDeactivateModalOpen] = useState(false);

  const isResearcherRole = currentUserRole === 'researcher';

  const allResearcherProfiles = useMemo(
    () =>
      buildUnifiedResearcherProfiles({
        researcherProfiles,
        researchers,
        cases,
        isResearcherRole,
        sessionProfileName: currentSessionProfile.name,
      }),
    [researcherProfiles, researchers, cases, isResearcherRole, currentSessionProfile.name]
  );

  const activeResearchersCount = useMemo(
    () => allResearcherProfiles.filter((r) => r.status !== 'inactive').length,
    [allResearcherProfiles]
  );
  const inactiveResearchersCount = useMemo(
    () => allResearcherProfiles.filter((r) => r.status === 'inactive').length,
    [allResearcherProfiles]
  );

  const filteredResearcherOptions = useMemo(
    () => filterResearcherOptionsByStatus(allResearcherProfiles, statusFilter),
    [allResearcherProfiles, statusFilter]
  );

  const currentResearcher = useMemo(
    () =>
      resolveCurrentResearcher({
        isResearcherRole,
        authResearcherId: authUser.researcherId,
        sessionProfileName: currentSessionProfile.name,
        filteredOptions: filteredResearcherOptions,
        allProfiles: allResearcherProfiles,
        selectedId: adminSelectedResearcherId,
      }),
    [
      isResearcherRole,
      authUser.researcherId,
      currentSessionProfile.name,
      filteredResearcherOptions,
      allResearcherProfiles,
      adminSelectedResearcherId,
    ]
  );

  const currentName = currentResearcher?.name?.trim() || '';
  const updateIntervalDays = getDataUpdateIntervalDays(scoringConfig);

  const isCaseOverdueLive = useCallback(
    (c: BeneficiaryCase) => checkResearcherCaseOverdue(c, updateIntervalDays),
    [updateIntervalDays]
  );

  const assignedCases = useMemo(
    () => cases.filter((c) => c.assignedResearcher?.trim() === currentName),
    [cases, currentName]
  );

  const stats = useMemo(
    () => computeResearcherStats({ assignedCases, currentResearcher, updateIntervalDays }),
    [assignedCases, currentResearcher, updateIntervalDays]
  );

  const researcherVisits = useMemo(
    () => visits.filter((v) => v.researcherName?.trim() === currentName),
    [visits, currentName]
  );
  const totalVisitsCount = useMemo(
    () => computeTotalVisitsCount(currentName, researcherVisits.length, isDemoMode),
    [currentName, researcherVisits.length, isDemoMode]
  );

  const unifiedFieldReports = useMemo(
    () =>
      buildUnifiedFieldReports({
        researcherVisits,
        researchReports,
        assignedCases,
        currentName,
      }),
    [researcherVisits, researchReports, assignedCases, currentName]
  );

  const filteredCases = useMemo(
    () =>
      filterResearcherCases({ assignedCases, caseFilter, searchQuery, isCaseOverdueLive }),
    [assignedCases, caseFilter, searchQuery, isCaseOverdueLive]
  );

  const filteredReports = useMemo(
    () => filterResearcherReports(unifiedFieldReports, searchQuery),
    [unifiedFieldReports, searchQuery]
  );

  const handleSelectResearcher = (newId: string) => {
    setAdminSelectedResearcherId(newId);
    setSearchQuery('');
    setCaseFilter('all');
  };
  const handleOpenAddModal = () => {
    setEditingResearcher(null);
    setIsFormModalOpen(true);
  };
  const handleOpenEditModal = () => {
    if (!currentResearcher) return;
    setEditingResearcher(currentResearcher);
    setIsFormModalOpen(true);
  };
  const handleFormSubmit = async (
    payload: ResearcherFormPayload
  ): Promise<ResearcherFormSubmitResult> => {
    if (editingResearcher) {
      const res = await updateResearcher(editingResearcher.id, payload, {
        skipAdminApi: isResearcherRole,
      });
      if (!res.success) {
        const msg = res.error || 'تعذر تحديث بيانات الباحث، يرجى المحاولة مرة أخرى';
        toast.error(msg);
        return { error: msg };
      }
      toast.success(
        isResearcherRole
          ? 'تم تحديث بيانات ملفك الميداني بنجاح'
          : payload.loginPassword
            ? 'تم تحديث بيانات الباحث وكلمة المرور بنجاح'
            : 'تم تحديث بيانات الباحث بنجاح'
      );
      setIsFormModalOpen(false);
      setEditingResearcher(null);
      return null;
    }

    const res = await addResearcher(payload);
    if (!res.success || !res.researcher) {
      const msg = res.error || 'تعذر إضافة الباحث، يرجى المحاولة مرة أخرى';
      toast.error(msg);
      return { error: msg };
    }
    return { createdResearcher: res.researcher };
  };
  const handleViewCreatedResearcher = (researcherId: string) => {
    setStatusFilter('all');
    setAdminSelectedResearcherId(researcherId);
    setSearchQuery('');
    setCaseFilter('all');
    setIsFormModalOpen(false);
    setEditingResearcher(null);
  };
  const handleConfirmDeactivate = async () => {
    if (!currentResearcher) return;
    const res = await toggleResearcherStatus(currentResearcher.id);
    if (!res.success) {
      toast.error(res.error || 'تعذر إيقاف حساب الباحث حالياً');
      return;
    }
    setIsDeactivateModalOpen(false);
    toast.info(`تم إيقاف حساب (${currentResearcher.name}) مؤقتاً مع حفظ كامل سجله التاريخي`);
  };
  const handleReactivate = async () => {
    if (!currentResearcher) return;
    const res = await toggleResearcherStatus(currentResearcher.id);
    if (!res.success) {
      toast.error(res.error || 'تعذر إعادة تفعيل حساب الباحث حالياً');
      return;
    }
    toast.success(`تم إعادة تفعيل حساب (${currentResearcher.name}) لإسناد الحالات الجديدة`);
  };

  return {
    cases,
    isResearcherRole,
    allResearcherProfiles,
    filteredResearcherOptions,
    activeResearchersCount,
    inactiveResearchersCount,
    currentResearcher,
    statusFilter,
    setStatusFilter,
    setAdminSelectedResearcherId,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    caseFilter,
    setCaseFilter,
    isFormModalOpen,
    setIsFormModalOpen,
    editingResearcher,
    setEditingResearcher,
    isDeactivateModalOpen,
    setIsDeactivateModalOpen,
    updateIntervalDays,
    isCaseOverdueLive,
    assignedCases,
    ...stats,
    researcherVisits,
    totalVisitsCount,
    unifiedFieldReports,
    filteredCases,
    filteredReports,
    setSelectedCaseId,
    openNewCaseModal,
    openFieldSurvey,
    handleSelectResearcher,
    handleOpenAddModal,
    handleOpenEditModal,
    handleFormSubmit,
    handleViewCreatedResearcher,
    handleConfirmDeactivate,
    handleReactivate,
  };
}
