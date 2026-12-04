'use client';

import { useMemo } from 'react';
import { FileText, Users, Wallet, ClipboardCheck, MessageSquareText } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { useApp } from '@/context/app-context';
import { calculateFieldSurveyCompleteness, getUnifiedMembers } from '@/lib/survey-completeness';
import { canUserReadCaseNote } from '@/lib/researcher-relations';
import { buildBeneficiaryLedger } from './details-ledger-helper';
import type { DetailsTabItem } from './details-tab-bar';

export function useCaseDetailsData(selectedCaseId: string | null) {
  const { user } = useAuth();
  const {
    cases,
    visits,
    caseNotes,
    fastTrackOrders,
    allocations,
    getDeliveryProof,
  } = useApp();

  const currentCase = useMemo(
    () => (selectedCaseId ? cases.find((c) => c.id === selectedCaseId) : undefined),
    [cases, selectedCaseId]
  );

  const caseVisits = useMemo(
    () => (selectedCaseId ? visits.filter((v) => v.caseId === selectedCaseId) : []),
    [visits, selectedCaseId]
  );

  const accessibleCaseNotes = useMemo(
    () =>
      selectedCaseId
        ? caseNotes
            .filter((n) => n.caseId === selectedCaseId && canUserReadCaseNote(n, user))
            .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
        : [],
    [caseNotes, selectedCaseId, user]
  );

  const caseFastTrackOrders = useMemo(
    () => (selectedCaseId ? fastTrackOrders.filter((o) => o.caseId === selectedCaseId) : []),
    [fastTrackOrders, selectedCaseId]
  );

  const checklist = useMemo(
    () => (currentCase ? calculateFieldSurveyCompleteness(currentCase) : null),
    [currentCase]
  );

  const members = useMemo(
    () => (currentCase ? getUnifiedMembers(currentCase) : []),
    [currentCase]
  );

  const totalMembersMedicalCost = useMemo(() => {
    const sick = members.filter((m) => Boolean(m.medical?.hasDisease));
    if (sick.length > 0) {
      return sick.reduce((sum, m) => sum + (m.medical?.monthlyTreatmentCost || 0), 0);
    }
    return currentCase?.financials?.medicalExpenses || 0;
  }, [members, currentCase]);

  const beneficiaryLedger = useMemo(
    () =>
      currentCase
        ? buildBeneficiaryLedger({
            currentCase,
            allocations,
            caseFastTrackOrders,
            getDeliveryProof,
          })
        : [],
    [allocations, currentCase, caseFastTrackOrders, getDeliveryProof]
  );

  const latestDeliveryProofEntry = useMemo(
    () => beneficiaryLedger.find((e) => Boolean(e.deliveryProof)),
    [beneficiaryLedger]
  );

  const activityCount = accessibleCaseNotes.length + caseVisits.length;

  const tabs: DetailsTabItem[] = useMemo(
    () => [
      { id: 'overview', label: 'نظرة عامة والملخص', icon: FileText },
      { id: 'family_health', label: `الأسرة والصحة (${members.length})`, icon: Users },
      { id: 'financials_survey', label: 'المالية والبحث الميداني', icon: Wallet },
      {
        id: 'completeness_docs',
        label: `موقف الاكتمال والمستندات (${checklist?.completenessPercentage ?? 0}%)`,
        icon: ClipboardCheck,
      },
      {
        id: 'activity',
        label: 'المناقشة والمتابعة',
        count: activityCount > 0 ? activityCount : undefined,
        icon: MessageSquareText,
      },
    ],
    [members.length, checklist?.completenessPercentage, activityCount]
  );

  return {
    isResearcherPOV: user.role === 'researcher',
    currentCase,
    caseVisits,
    accessibleCaseNotes,
    caseFastTrackOrders,
    checklist,
    members,
    totalMembersMedicalCost,
    beneficiaryLedger,
    latestDeliveryProofEntry,
    activityCount,
    tabs,
  };
}
