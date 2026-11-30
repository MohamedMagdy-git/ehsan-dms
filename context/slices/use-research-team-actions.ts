import React, { useCallback } from 'react';
import {
  BeneficiaryCase,
  FieldVisit,
  CaseResearchReport,
  ScoringRulesConfig,
  CaseStatus,
  MockAttachment,
  CaseNote,
  CaseStudyReport,
  DocumentsChecklist,
  HousingCondition,
  CaseSurveyAnswers,
  ResearcherProfile,
} from '@/types';
import { resolveResearcherId } from '@/lib/researcher-relations';
import { normalizeCaseStatus } from '@/lib/case-status';

export interface UseResearchTeamActionsParams {
  cases: BeneficiaryCase[];
  setCases: React.Dispatch<React.SetStateAction<BeneficiaryCase[]>>;
  setVisits: React.Dispatch<React.SetStateAction<FieldVisit[]>>;
  setResearchReports: React.Dispatch<React.SetStateAction<CaseResearchReport[]>>;
  setCaseNotes: React.Dispatch<React.SetStateAction<CaseNote[]>>;
  researcherProfiles: ResearcherProfile[];
  setResearcherProfiles: React.Dispatch<React.SetStateAction<ResearcherProfile[]>>;
  authUser: {
    role: string;
    researcherId?: string | null;
  };
  addAuditLog: (action: string, details: string) => void;
  syncDraftAllocationsWithCases: (
    nextCases: BeneficiaryCase[],
    overrideConfig?: ScoringRulesConfig,
    targetPeriod?: string
  ) => void;
}

export function useResearchTeamActions({
  cases,
  setCases,
  setVisits,
  setResearchReports,
  setCaseNotes,
  researcherProfiles,
  setResearcherProfiles,
  authUser,
  addAuditLog,
  syncDraftAllocationsWithCases,
}: UseResearchTeamActionsParams) {
  const addVisit = (visitData: Omit<FieldVisit, 'id'>) => {
    const resolvedResearcherId = resolveResearcherId(
      visitData.researcherName,
      visitData.researcherId ||
        (authUser.role === 'researcher' ? authUser.researcherId : undefined)
    );
    const newVisit: FieldVisit = {
      ...visitData,
      researcherId: resolvedResearcherId,
      id: `visit-${Date.now()}`,
    };
    setVisits((prev) => [newVisit, ...prev]);

    const nextCases = cases.map((c) => {
      if (c.id === visitData.caseId) {
        const canonical = normalizeCaseStatus(c.status, c.isVisitOverdue);
        return {
          ...c,
          status: canonical === 'needs_update' ? ('approved' as CaseStatus) : c.status,
          lastVisitDate: visitData.visitDate,
          nextVisitDueDate: visitData.scheduledNextDate,
          isVisitOverdue: false,
        };
      }
      return c;
    });
    setCases(nextCases);
    syncDraftAllocationsWithCases(nextCases);

    addAuditLog('تسجيل زيارة ميدانية', `توثيق زيارة ميدانية للحالة ${visitData.caseName} بواسطة ${visitData.researcherName}`);
  };

  const addResearcher = useCallback(
    (data: {
      name: string;
      roleTitle: string;
      phone: string;
      email?: string;
      assignedDistricts: string[];
      bio?: string;
      status?: 'active' | 'inactive';
    }): ResearcherProfile => {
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

      const newProfile: ResearcherProfile = {
        id: `res-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        name: trimmedName,
        roleTitle: data.roleTitle.trim() || 'باحث ميداني معتمد',
        phone: data.phone.trim() || 'غير مسجل',
        email: data.email?.trim() || 'غير مسجل',
        assignedDistricts:
          cleanedDistricts.length > 0 ? cleanedDistricts : ['نطاق عام'],
        joinedDate: new Date().toISOString().split('T')[0],
        totalVisitsConducted: 0,
        activeAssignedCasesCount: 0,
        pendingVisitsCount: 0,
        completionRate: 100,
        bio:
          data.bio?.trim() ||
          'باحث ميداني معتمد لمتابعة الأسر المستحقة وتوثيق الزيارات الدورية في منظومة إحسان.',
        status: data.status || 'active',
      };

      setResearcherProfiles((prev) => [...prev, newProfile]);
      addAuditLog(
        'إضافة باحث ميداني جديد',
        `تم تسجيل الباحث (${newProfile.name} — ${newProfile.roleTitle}) في فريق البحث الميداني`
      );
      return newProfile;
    },
    [researcherProfiles, setResearcherProfiles, addAuditLog]
  );

  const updateResearcher = useCallback(
    (
      id: string,
      updates: Partial<
        Pick<
          ResearcherProfile,
          'name' | 'roleTitle' | 'phone' | 'email' | 'assignedDistricts' | 'bio' | 'status'
        >
      >
    ) => {
      const target = researcherProfiles.find((r) => r.id === id);
      if (!target) return;

      const oldName = target.name.trim();
      const nextName = updates.name ? updates.name.trim() : oldName;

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
          };
        })
      );

      // تحديث الاسم في الحالات والزيارات والتقارير المرتبطة للحفاظ على سلامة السجل التاريخي 100%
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
        'تعديل بيانات باحث ميداني',
        `تم تحديث بيانات الباحث (${nextName}) في سجل فريق البحث الميداني`
      );
    },
    [
      researcherProfiles,
      setResearcherProfiles,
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
          ? `تم إيقاف حساب الباحث (${target.name}) عن إسناد الحالات الجديدة مع الاحتفاظ بكامل السجل التاريخي للحالات والزيارات وإثباتات التسليم`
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

  const submitCaseStudyReport = useCallback(
    (report: CaseStudyReport) => {
      const now = new Date().toISOString().split('T')[0];
      const visitDateValue = report.visitDate || now;
      const nextDueObj = new Date(visitDateValue);
      nextDueObj.setMonth(nextDueObj.getMonth() + 6);
      const nextDueDateStr = Number.isNaN(nextDueObj.getTime())
        ? now
        : nextDueObj.toISOString().split('T')[0];

      const mapHousingStatusToCondition = (status: string): HousingCondition => {
        if (status === 'owned' || status.includes('ملك')) return 'owned';
        if (status === 'rent_stable' || status.includes('قديم') || status.includes('شبه مستقر')) {
          return 'rent_stable';
        }
        if (status === 'dilapidated_urgent' || status.includes('آيل للسقوط') || status.includes('غير لائق')) {
          return 'dilapidated_urgent';
        }
        return 'rent_unstable';
      };

      let targetCaseId = report.caseId;
      const existingTargetCase = targetCaseId
        ? cases.find((c) => c.id === targetCaseId)
        : undefined;

      const coreChecklist: DocumentsChecklist = {
        nationalIdsAdults: Boolean(report.attachments?.nationalIdsAdults),
        birthCertificatesMinors: Boolean(report.attachments?.birthCertificatesMinors),
        insurancePrintOut: Boolean(report.attachments?.insurancePrintOut),
        utilityReceipt: Boolean(report.attachments?.utilityReceipt),
        leaseContractOrRentReceipt: Boolean(report.attachments?.leaseContractOrRentReceipt),
        recentMedicalProof: Boolean(report.attachments?.recentMedicalProof),
        deathOrDivorceCertificates: Boolean(report.attachments?.deathOrDivorceCertificates),
      };

      const isIncompleteCoreDocs =
        !coreChecklist.nationalIdsAdults ||
        !coreChecklist.birthCertificatesMinors ||
        !coreChecklist.insurancePrintOut ||
        !coreChecklist.utilityReceipt;

      const mappedAttachments: MockAttachment[] = (report.attachments?.uploadedFiles || []).map((f) => ({
        id: f.id,
        title: f.title,
        category:
          f.category === 'voiceRecording'
            ? 'voice_memo'
            : f.category === 'adultIds' || f.category === 'national_id'
            ? 'national_id'
            : f.category === 'minorCerts' || f.category === 'family_records'
            ? 'family_records'
            : f.category === 'medicalProof' || f.category === 'medical_report'
            ? 'medical_report'
            : f.category === 'income_proof'
            ? 'income_proof'
            : f.category === 'utility_bill'
            ? 'utility_bill'
            : 'housing_contract',
        fileName: f.fileName,
        fileSize: f.category === 'voiceRecording' ? '320 KB' : '1.4 MB',
        uploadDate: visitDateValue,
        url: f.url,
        durationSeconds: f.durationSeconds,
      }));

      const nonVoiceAttachmentsCount = mappedAttachments.filter((a) => a.category !== 'voice_memo').length;
      const mappedHousingCondition = mapHousingStatusToCondition(String(report.housingStatus || ''));
      const cleanCaseSummary = (report.caseSummary || '').trim();
      const cleanRecommendation = (report.additionalNotesAndRemarks || '').trim();
      const recMetaParts: string[] = [];
      if (report.recommendedAssistanceType?.trim()) {
        recMetaParts.push(`نوع المساعدة: ${report.recommendedAssistanceType.trim()}`);
      }
      if (typeof report.recommendedMonthlyAmount === 'number') {
        recMetaParts.push(
          `المبلغ المقترح: ${report.recommendedMonthlyAmount.toLocaleString('en-US')} ج.م/شهرياً`
        );
      }
      const recMetaHeader = recMetaParts.join(' · ');
      const combinedRecommendation = recMetaHeader
        ? cleanRecommendation
          ? `${recMetaHeader}\n${cleanRecommendation}`
          : recMetaHeader
        : cleanRecommendation;
      const researcherLabel = report.visitorName || 'أ. هبة الشامي';

      const auditStepLog =
        existingTargetCase?.status === 'needs_revision'
          ? `[${visitDateValue}] استكمال وإرسال نواقص البحث الميداني بواسطة (${researcherLabel}) وإعادة إحالة الملف للمراجعة.`
          : `[${visitDateValue}] إتمام وإرسال استمارة البحث الميداني بواسطة (${researcherLabel}) بانتظار الاعتماد الإداري.`;

      let resolvedCaseCode = existingTargetCase?.code || 'EHS-NEW';

      const surveyAnswersSnapshot: CaseSurveyAnswers = {
        schemaVersion: 1,
        submittedAt: report.updatedAt || new Date().toISOString(),
        visitDate: visitDateValue,
        caseName: report.caseName?.trim() || undefined,
        visitorName: researcherLabel,
        contactPhone: report.contactPhone?.trim() || undefined,
        secondaryPhone: report.secondaryPhone?.trim() || undefined,
        address: report.address?.trim() || undefined,
        referralSource: report.referralSource?.trim() || undefined,
        priorityLevel: report.priorityLevel,
        housingStatus: String(report.housingStatus || '').trim() || undefined,
        housingFacilities: report.housingFacilities,
        caseSummary: cleanCaseSummary || undefined,
        landmarkAddress: report.landmarkAddress?.trim() || undefined,
        basicIncomeSources: report.basicIncomeSources?.trim() || undefined,
        basicIncomeAmount: Number(report.basicIncomeAmount) || 0,
        additionalIncomeSources: report.additionalIncomeSources?.trim() || undefined,
        additionalIncomeAmount: Number(report.additionalIncomeAmount) || 0,
        familyAssets: report.familyAssets?.trim() || undefined,
        monthlyBasicExpenses: Number(report.monthlyBasicExpenses) || 0,
        monthlyDebtsInstallments: Number(report.monthlyDebtsInstallments) || 0,
        debtsAndObligations: report.debtsAndObligations?.trim() || undefined,
        netFinancialGap: Number(report.netFinancialGap) || 0,
        financialGapDocumentation: report.financialGapDocumentation?.trim() || undefined,
        medicalConditionDescription: report.medicalConditionDescription?.trim() || undefined,
        chronicVerification: report.chronicVerification?.trim() || undefined,
        stateHealthInsuranceDetails: report.stateHealthInsuranceDetails?.trim() || undefined,
        monthlyMedicalCosts: Number(report.monthlyMedicalCosts) || 0,
        recommendedAssistanceType: report.recommendedAssistanceType?.trim() || undefined,
        recommendedMonthlyAmount:
          typeof report.recommendedMonthlyAmount === 'number'
            ? report.recommendedMonthlyAmount
            : undefined,
        additionalNotesAndRemarks: cleanRecommendation || undefined,
        finalConfirmationChecked: true,
      };

      if (targetCaseId) {
        setCases((prev) =>
          prev.map((c) => {
            if (c.id === targetCaseId) {
              const mergedAttachments =
                mappedAttachments.length > 0
                  ? [
                      ...mappedAttachments,
                      ...(c.attachments || []).filter(
                        (existing) => !mappedAttachments.some((m) => m.fileName === existing.fileName)
                      ),
                    ]
                  : c.attachments;

              return {
                ...c,
                primaryName: report.caseName || c.primaryName,
                fullName: report.caseName || c.fullName,
                phone: report.contactPhone || c.phone,
                secondaryPhone: report.secondaryPhone ?? c.secondaryPhone,
                address: report.address || c.address,
                directionsNote:
                  report.landmarkAddress !== undefined
                    ? report.landmarkAddress.trim() || undefined
                    : c.directionsNote,
                gpsLocation: report.gpsLocation || c.gpsLocation,
                referralSource: report.referralSource || c.referralSource,
                caseSummary: cleanCaseSummary || c.caseSummary,
                researcherRecommendation: combinedRecommendation || c.researcherRecommendation,
                recommendedAssistanceType:
                  report.recommendedAssistanceType?.trim() || c.recommendedAssistanceType,
                recommendedMonthlyAmount:
                  typeof report.recommendedMonthlyAmount === 'number'
                    ? report.recommendedMonthlyAmount
                    : c.recommendedMonthlyAmount,
                researcherJustification: cleanRecommendation || c.researcherJustification,
                adminRevisionNote: undefined,
                housingFacilities: report.housingFacilities || c.housingFacilities,
                assignedResearcher: researcherLabel || c.assignedResearcher,
                researcherId:
                  resolveResearcherId(
                    researcherLabel || c.assignedResearcher,
                    c.researcherId ||
                      (authUser.role === 'researcher' ? authUser.researcherId : undefined)
                  ),
                status: 'pending_review' as CaseStatus,
                priority: report.priorityLevel || c.priority,
                lastAssessmentDate: visitDateValue,
                lastVisitDate: visitDateValue,
                nextVisitDueDate: nextDueDateStr,
                isVisitOverdue: false,
                voiceNoteUrl: report.voiceNoteUrl || c.voiceNoteUrl,
                voiceNoteDuration: report.voiceNoteDuration || c.voiceNoteDuration,
                attachments: mergedAttachments,
                documentsChecklist: coreChecklist,
                householdMembers:
                  report.familyMembers && report.familyMembers.length > 0
                    ? report.familyMembers.map((m) => ({
                        id: m.id || `m-${Date.now()}-${m.orderNumber}`,
                        name: m.name,
                        relation: m.relation,
                        age: Number(m.age) || 30,
                        educationLevel: m.educationLevel || 'متوسط',
                        healthStatus: m.chronicIllness?.conditionName
                          ? `مريض مزمن (${m.chronicIllness.conditionName})`
                          : 'سليم',
                        workStatus: m.currentJob || 'لا يعمل',
                        maritalStatus: m.maritalStatus,
                        workCapacity: m.workCapacity,
                      }))
                    : c.householdMembers,
                financials: {
                  ...c.financials,
                  directIncome: report.basicIncomeAmount || 0,
                  indirectIncome: report.additionalIncomeAmount || 0,
                  basicExpenses: report.monthlyBasicExpenses || 0,
                  medicalExpenses: report.monthlyMedicalCosts || 0,
                  netFinancialGap: report.netFinancialGap || 0,
                  estimatedAssistanceNeed:
                    typeof report.recommendedMonthlyAmount === 'number'
                      ? report.recommendedMonthlyAmount
                      : report.netFinancialGap || 0,
                },
                vulnerability: {
                  ...c.vulnerability,
                  hasChronicIllness: Boolean(
                    report.medicalConditionDescription && report.chronicVerification !== 'لا يوجد'
                  ),
                  chronicIllnessDetails: report.medicalConditionDescription,
                  housingCondition: mappedHousingCondition,
                  incompleteDocuments: isIncompleteCoreDocs,
                },
                notes: c.notes ? `${auditStepLog}\n\n${c.notes}`.trim() : auditStepLog,
                surveyAnswers: surveyAnswersSnapshot,
              };
            }
            return c;
          })
        );
      } else {
        const newCode = `EHS-${Math.floor(100 + Math.random() * 900)}`;
        resolvedCaseCode = newCode;
        targetCaseId = `case-${Date.now()}`;
        const newCase: BeneficiaryCase = {
          id: targetCaseId,
          code: newCode,
          primaryName: report.caseName,
          fullName: report.caseName,
          nationalId: `${Math.floor(28000000000000 + Math.random() * 900000000000)}`,
          phone: report.contactPhone,
          secondaryPhone: report.secondaryPhone,
          governorate: 'القاهرة',
          district: report.address.split(' ')[0] || 'المنطقة',
          address: report.address,
          directionsNote: report.landmarkAddress?.trim() || undefined,
          gpsLocation: report.gpsLocation,
          referralSource: report.referralSource,
          caseSummary: cleanCaseSummary || undefined,
          researcherRecommendation: combinedRecommendation || undefined,
          recommendedAssistanceType: report.recommendedAssistanceType?.trim() || undefined,
          recommendedMonthlyAmount:
            typeof report.recommendedMonthlyAmount === 'number'
              ? report.recommendedMonthlyAmount
              : undefined,
          researcherJustification: cleanRecommendation || undefined,
          housingFacilities: report.housingFacilities,
          assignedResearcher: researcherLabel,
          researcherId: resolveResearcherId(
            researcherLabel,
            authUser.role === 'researcher' ? authUser.researcherId : undefined
          ),
          registrationDate: now,
          status: 'pending_review' as CaseStatus,
          priority: report.priorityLevel || 'high',
          lastAssessmentDate: visitDateValue,
          lastVisitDate: visitDateValue,
          nextVisitDueDate: nextDueDateStr,
          isVisitOverdue: false,
          historicalAssistanceTotal: 0,
          voiceNoteUrl: report.voiceNoteUrl,
          voiceNoteDuration: report.voiceNoteDuration,
          attachments: mappedAttachments,
          documentsChecklist: coreChecklist,
          householdMembers: (report.familyMembers || []).map((m) => ({
            id: m.id || `m-${Date.now()}-${m.orderNumber}`,
            name: m.name,
            relation: m.relation,
            age: Number(m.age) || 30,
            educationLevel: m.educationLevel || 'متوسط',
            healthStatus: m.chronicIllness?.conditionName
              ? `مريض مزمن (${m.chronicIllness.conditionName})`
              : 'سليم',
            workStatus: m.currentJob || 'لا يعمل',
            maritalStatus: m.maritalStatus,
            workCapacity: m.workCapacity,
          })),
          financials: {
            directIncome: report.basicIncomeAmount || 0,
            indirectIncome: report.additionalIncomeAmount || 0,
            basicExpenses: report.monthlyBasicExpenses || 0,
            medicalExpenses: report.monthlyMedicalCosts || 0,
            externalAid: 0,
            netFinancialGap: report.netFinancialGap || 0,
            estimatedAssistanceNeed:
              typeof report.recommendedMonthlyAmount === 'number'
                ? report.recommendedMonthlyAmount
                : report.netFinancialGap || 0,
          },
          vulnerability: {
            hasChronicIllness: Boolean(
              report.medicalConditionDescription && report.chronicVerification !== 'لا يوجد'
            ),
            chronicIllnessDetails: report.medicalConditionDescription,
            isOrphanHousehold: false,
            orphanCount: 0,
            dependentsCount: Math.max(1, (report.familyMembers?.length || 1) - 1),
            housingCondition: mappedHousingCondition,
            foodInsecurityLevel: 'moderate',
            workCapacity: 'partial',
            confidenceScore: 95,
            incompleteDocuments: isIncompleteCoreDocs,
            exceptionApproved: false,
          },
          notes: auditStepLog,
          surveyAnswers: surveyAnswersSnapshot,
        };

        setCases((prev) => [newCase, ...prev]);
      }

      const cleanObservations =
        cleanCaseSummary || 'تم إتمام البحث الميداني والمعاينة على الطبيعة.';
      const cleanRecommendedChanges = report.executiveSummary
        ? report.executiveSummary.justificationText
        : combinedRecommendation || 'يوصى بمراجعة الملف واعتماد الاستحقاق المناسب.';

      const resolvedReportResearcherId = resolveResearcherId(
        researcherLabel,
        existingTargetCase?.researcherId ||
          (authUser.role === 'researcher' ? authUser.researcherId : undefined)
      );

      const newReport: CaseResearchReport = {
        id: `rep-${Date.now()}`,
        caseId: targetCaseId,
        caseCode: resolvedCaseCode,
        caseName: report.caseName,
        researcherName: researcherLabel,
        researcherId: resolvedReportResearcherId,
        reportDate: visitDateValue,
        visitType: 'initial_field',
        housingNotes: `${report.housingStatus}: ${cleanObservations}`,
        incomeObservations:
          report.basicIncomeSources +
          (report.additionalIncomeSources ? ` - ${report.additionalIncomeSources}` : ''),
        healthObservations: report.medicalConditionDescription,
        recommendations: cleanRecommendedChanges,
        trustScore: 95,
        documentsStatus: isIncompleteCoreDocs ? 'incomplete_trusted' : 'complete',
        assessedScore: 85,
      };

      setResearchReports((prev) => [newReport, ...prev]);

      // تحديث سجل الزيارة لنفس الدورة (أو إنشاء زيارة جديدة إذا لم تُسجل زيارة سابقة لهذه الدورة)
      const visitPayload: Omit<FieldVisit, 'id'> = {
        caseId: targetCaseId,
        caseCode: resolvedCaseCode,
        caseName: report.caseName,
        researcherName: researcherLabel,
        researcherId: resolvedReportResearcherId,
        visitDate: visitDateValue,
        scheduledNextDate: nextDueDateStr,
        status: 'completed',
        observations: cleanObservations,
        recommendedChanges: cleanRecommendedChanges,
        attachmentsCount: nonVoiceAttachmentsCount,
        voiceNoteUrl: report.voiceNoteUrl,
        gpsLocation: report.gpsLocation
          ? {
              latitude: report.gpsLocation.latitude,
              longitude: report.gpsLocation.longitude,
              mapsUrl: report.gpsLocation.mapsUrl,
            }
          : undefined,
        checklistSummary: { ...coreChecklist },
      };

      setVisits((prev) => {
        const isCurrentCycleRevision =
          existingTargetCase?.status === 'needs_revision' ||
          existingTargetCase?.status === 'pending_review';
        const existingIndex = prev.findIndex(
          (v) =>
            v.caseId === targetCaseId &&
            (isCurrentCycleRevision || v.visitDate === visitDateValue)
        );

        if (existingIndex !== -1) {
          return prev.map((v, idx) =>
            idx === existingIndex ? { ...v, ...visitPayload } : v
          );
        }

        return [
          {
            ...visitPayload,
            id: `visit-${Date.now()}`,
          },
          ...prev,
        ];
      });

      addAuditLog(
        'تسجيل بحث حالة ميداني',
        `تم إرسال استمارة بحث حالة (${report.caseName}) بالحالة: pending_review (بانتظار المراجعة والاعتماد)`
      );
    },
    [
      cases,
      setCases,
      setResearchReports,
      setVisits,
      addAuditLog,
      authUser.role,
      authUser.researcherId,
    ]
  );

  return {
    addVisit,
    addResearcher,
    updateResearcher,
    toggleResearcherStatus,
    addCustomResearcher,
    submitCaseStudyReport,
  };
}
