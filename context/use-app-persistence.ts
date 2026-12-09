'use client';

import React, { useEffect } from 'react';
import {
  BeneficiaryCase,
  Donation,
  FieldVisit,
  MonthlyAllocation,
  ScoringRulesConfig,
  AuditLog,
  ChronicDiseaseConfig,
  NeedReasonConfig,
  ReferralSourceConfig,
  CaseNote,
  ResearcherProfile,
  OrganizationBrandingInfo,
} from '@/types';
import {
  DEFAULT_NEED_REASON_CONFIGS,
  DEFAULT_REFERRAL_SOURCE_CONFIGS,
} from '@/lib/survey-constants';
import {
  INITIAL_SEED_DELIVERED_DATES,
} from '@/lib/delivery-proof-helpers';
import {
  INITIAL_CASES,
  INITIAL_DONATIONS,
} from '@/data/initial-mock-data';
import { DEFAULT_SCORING_CONFIG } from '@/services/scoring-engine';
import {
  calculateAllocationSummary,
  doesDraftAllocationNeedSync,
  reconcileDraftAllocationWithCases,
  formatPeriodLabelFromDate,
} from '@/services/allocation-engine';
import { normalizeVisitResearcher } from '@/lib/researcher-relations';
import {
  STORAGE_KEYS,
  DEFAULT_ORGANIZATION_BRANDING,
  normalizeCaseWithLifecycle,
  buildInitialResearcherProfiles,
} from '@/context/app-context.helpers';

export interface UseAppPersistenceParams {
  cases: BeneficiaryCase[];
  setCases: React.Dispatch<React.SetStateAction<BeneficiaryCase[]>>;
  donations: Donation[];
  setDonations: React.Dispatch<React.SetStateAction<Donation[]>>;
  visits: FieldVisit[];
  setVisits: React.Dispatch<React.SetStateAction<FieldVisit[]>>;
  allocations: Record<string, MonthlyAllocation>;
  setAllocations: React.Dispatch<React.SetStateAction<Record<string, MonthlyAllocation>>>;
  scoringConfig: ScoringRulesConfig;
  setScoringConfig: React.Dispatch<React.SetStateAction<ScoringRulesConfig>>;
  auditLogs: AuditLog[];
  setAuditLogs: React.Dispatch<React.SetStateAction<AuditLog[]>>;
  chronicDiseases: ChronicDiseaseConfig[];
  setChronicDiseases: React.Dispatch<React.SetStateAction<ChronicDiseaseConfig[]>>;
  needReasons: NeedReasonConfig[];
  setNeedReasons: React.Dispatch<React.SetStateAction<NeedReasonConfig[]>>;
  referralSources: ReferralSourceConfig[];
  setReferralSources: React.Dispatch<React.SetStateAction<ReferralSourceConfig[]>>;
  caseNotes: CaseNote[];
  setCaseNotes: React.Dispatch<React.SetStateAction<CaseNote[]>>;
  researcherProfiles: ResearcherProfile[];
  setResearcherProfiles: React.Dispatch<React.SetStateAction<ResearcherProfile[]>>;
  researchers: string[];
  deliveredCustodyIds: string[];
  setDeliveredCustodyIds: React.Dispatch<React.SetStateAction<string[]>>;
  deliveredDates: Record<string, string>;
  setDeliveredDates: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  organizationBranding: OrganizationBrandingInfo;
  setOrganizationBranding: React.Dispatch<React.SetStateAction<OrganizationBrandingInfo>>;
  isHydrated: boolean;
  setIsHydrated: React.Dispatch<React.SetStateAction<boolean>>;
}

export function useAppPersistence({
  cases,
  setCases,
  donations,
  setDonations,
  visits,
  setVisits,
  allocations,
  setAllocations,
  scoringConfig,
  setScoringConfig,
  auditLogs,
  setAuditLogs,
  chronicDiseases,
  setChronicDiseases,
  needReasons,
  setNeedReasons,
  referralSources,
  setReferralSources,
  caseNotes,
  setCaseNotes,
  researcherProfiles,
  setResearcherProfiles,
  researchers,
  deliveredCustodyIds,
  setDeliveredCustodyIds,
  deliveredDates,
  setDeliveredDates,
  organizationBranding,
  setOrganizationBranding,
  isHydrated,
  setIsHydrated,
}: UseAppPersistenceParams): void {
  // Restore persisted state after initial client mount to prevent SSR hydration mismatch
  useEffect(() => {
    try {
      let hydratedScoring: ScoringRulesConfig = DEFAULT_SCORING_CONFIG;
      const savedScoring = localStorage.getItem(STORAGE_KEYS.SCORING);
      if (savedScoring) {
        try {
          hydratedScoring = {
            ...DEFAULT_SCORING_CONFIG,
            ...JSON.parse(savedScoring),
          };
          setScoringConfig(hydratedScoring);
        } catch (err) {
          console.warn('Failed to parse scoring config:', err);
        }
      }

      let hydratedCases: BeneficiaryCase[] = INITIAL_CASES.map((c) =>
        normalizeCaseWithLifecycle(c, hydratedScoring)
      );
      let hydratedDonations: Donation[] = INITIAL_DONATIONS;

      const savedCases = localStorage.getItem(STORAGE_KEYS.CASES);
      if (savedCases) {
        const parsedCases = JSON.parse(savedCases);
        if (Array.isArray(parsedCases)) {
          const initialCaseById = new Map(INITIAL_CASES.map((ic) => [ic.id, ic]));
          hydratedCases = parsedCases.map((c: BeneficiaryCase) => {
            const seedCase = initialCaseById.get(c.id);
            let nextCase = c;
            if (c.payoutMethod === undefined && seedCase?.payoutMethod !== undefined) {
              nextCase = {
                ...nextCase,
                payoutMethod: seedCase.payoutMethod,
                walletNumber: nextCase.walletNumber ?? seedCase.walletNumber,
              };
            }
            if (!nextCase.surveyAnswers?.mobileSurvey && seedCase?.surveyAnswers?.mobileSurvey) {
              nextCase = {
                ...nextCase,
                adminRevisionNote: seedCase.adminRevisionNote ?? nextCase.adminRevisionNote,
                documentsChecklist: seedCase.documentsChecklist ?? nextCase.documentsChecklist,
                surveyAnswers: {
                  ...(nextCase.surveyAnswers || seedCase.surveyAnswers),
                  mobileSurvey: seedCase.surveyAnswers.mobileSurvey,
                },
              };
            }
            return normalizeCaseWithLifecycle(nextCase, hydratedScoring);
          });
          setCases(hydratedCases);
        }
      }

      const savedDonations = localStorage.getItem(STORAGE_KEYS.DONATIONS);
      if (savedDonations) {
        const parsedDonations = JSON.parse(savedDonations);
        if (Array.isArray(parsedDonations)) {
          // في الإصدار الأول (Phase 1): توحيد جميع التبرعات داخل الخزينة الموحدة
          hydratedDonations = parsedDonations.map((d: Donation) => ({
            ...d,
            restrictionType: 'unrestricted',
          }));
          setDonations(hydratedDonations);
        }
      }

      const savedChronicDiseases = localStorage.getItem(STORAGE_KEYS.CHRONIC_DISEASES);
      if (savedChronicDiseases) {
        try {
          const parsed = JSON.parse(savedChronicDiseases);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setChronicDiseases(parsed);
          }
        } catch (err) {
          console.warn('Failed to parse chronic diseases:', err);
        }
      }

      const savedNeedReasons = localStorage.getItem(STORAGE_KEYS.NEED_REASONS);
      if (savedNeedReasons) {
        setNeedReasons(DEFAULT_NEED_REASON_CONFIGS);
      }

      const savedReferralSources = localStorage.getItem(STORAGE_KEYS.REFERRAL_SOURCES);
      if (savedReferralSources) {
        try {
          const parsed = JSON.parse(savedReferralSources);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const sanitized = parsed
              .filter(
                (item): item is ReferralSourceConfig =>
                  Boolean(
                    item &&
                      typeof item.id === 'string' &&
                      typeof item.label === 'string' &&
                      item.label.trim()
                  )
              )
              .map((item) => ({
                ...item,
                label: item.label.trim(),
                isActive: typeof item.isActive === 'boolean' ? item.isActive : true,
                origin: item.origin === 'field' ? ('field' as const) : ('system' as const),
              }));
            const existingIds = new Set(sanitized.map((item) => item.id));
            const missingDefaults = DEFAULT_REFERRAL_SOURCE_CONFIGS.filter(
              (def) => !existingIds.has(def.id)
            );
            setReferralSources([...missingDefaults, ...sanitized]);
          }
        } catch (err) {
          console.warn('Failed to parse referral sources:', err);
        }
      }

      const savedVisits = localStorage.getItem(STORAGE_KEYS.VISITS);
      if (savedVisits) {
        const parsedVisits = JSON.parse(savedVisits);
        if (Array.isArray(parsedVisits)) {
          setVisits(parsedVisits.map(normalizeVisitResearcher));
        }
      }

      const savedAudit = localStorage.getItem(STORAGE_KEYS.AUDIT);
      if (savedAudit) {
        try {
          const parsed = JSON.parse(savedAudit);
          if (Array.isArray(parsed)) {
            const normalizeDigits = (val: string) =>
              String(val || '')
                .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
                .replace(/٬/g, ',')
                .replace(/٫/g, '.');
            const seenAuditIds = new Set<string>();
            const sanitizedAudit = parsed
              .filter(
                (log: AuditLog) =>
                  log &&
                  log.action !== 'توليد مقترح تخصيص للصرف' &&
                  !String(log.action || '').includes('توليد مقترح تخصيص')
              )
              .map((log: AuditLog, idx: number) => {
                let uniqueId = log.id;
                if (!uniqueId || seenAuditIds.has(uniqueId)) {
                  uniqueId = `${uniqueId || 'audit'}-${idx}-${Math.random().toString(36).substring(2, 7)}`;
                }
                seenAuditIds.add(uniqueId);
                return {
                  ...log,
                  id: uniqueId,
                  timestamp: normalizeDigits(log.timestamp),
                  action: normalizeDigits(log.action),
                  details: normalizeDigits(log.details),
                };
              })
              .slice(0, 50);
            setAuditLogs(sanitizedAudit);
          }
        } catch (e) {
          console.warn('Failed to parse audit logs from storage:', e);
        }
      }

      const savedAllocations = localStorage.getItem(STORAGE_KEYS.ALLOCATIONS);
      if (savedAllocations) {
        try {
          const parsed = JSON.parse(savedAllocations) as Record<string, MonthlyAllocation>;
          const receivedTotalHydrated = hydratedDonations
            .filter((d) => d.status === 'received')
            .reduce((sum, d) => sum + d.amount, 0);
          const approvedDisbursedHydrated = Object.values(parsed)
            .filter((a) => a.status === 'approved' || a.status === 'closed')
            .reduce(
              (sum, a) =>
                sum + (a.treasuryDeduction?.totalDeducted ?? a.summary?.totalAllocated ?? 0),
              0
            );
          const unifiedLiveRemaining = Math.max(0, receivedTotalHydrated - approvedDisbursedHydrated);

          const sanitized: Record<string, MonthlyAllocation> = {};
          for (const [k, v] of Object.entries(parsed)) {
            const sanitizedItems = (v.items || []).map((item) => {
              if (v.status === 'draft') {
                return {
                  ...item,
                  fundSource: 'unrestricted_pool' as const,
                  fundSourceName: item.fundSourceName?.includes('موقوفة')
                    ? item.fundSourceName
                    : 'الخزينة الموحدة',
                };
              }
              return item;
            });
            // إزالة سقف 113,000 القديم تلقائياً لصالح صافي الخزينة الموحدة في المسودات الدورية
            const isRegularDraft = v.status === 'draft' && (v.cycleType || 'regular') === 'regular';
            const budgetVal =
              isRegularDraft && (v.totalBudget === 113000 || v.totalBudget === 188000)
                ? unifiedLiveRemaining
                : v.totalBudget;
            const inferredDate =
              v.periodDate ||
              v.executionDate ||
              (/^\d{4}-\d{2}$/.test(k) ? `${k}-15` : new Date().toISOString().split('T')[0]);
            const normalizedAlloc: MonthlyAllocation = {
              ...v,
              cycleType: v.cycleType || 'regular',
              periodDate: inferredDate,
              executionDate: v.executionDate || inferredDate,
              periodLabel: v.periodLabel || formatPeriodLabelFromDate(inferredDate, k),
              batchTitle: v.batchTitle || v.periodLabel || formatPeriodLabelFromDate(inferredDate, k),
              totalBudget: budgetVal,
              unrestrictedBudget: budgetVal,
              restrictedBudget: 0,
              items: sanitizedItems,
              summary: calculateAllocationSummary(sanitizedItems, budgetVal),
            };

            sanitized[k] =
              normalizedAlloc.status === 'draft' &&
              doesDraftAllocationNeedSync(normalizedAlloc, hydratedCases, hydratedScoring)
                ? reconcileDraftAllocationWithCases(
                    normalizedAlloc,
                    hydratedCases,
                    hydratedDonations,
                    hydratedScoring
                  )
                : normalizedAlloc;
          }
          setAllocations(sanitized);
        } catch (err) {
          console.warn('Failed to parse saved allocations:', err);
        }
      } else if (savedCases) {
        setAllocations((prev) => {
          const updated: Record<string, MonthlyAllocation> = {};
          for (const [k, alloc] of Object.entries(prev)) {
            updated[k] =
              alloc.status === 'draft' &&
              doesDraftAllocationNeedSync(alloc, hydratedCases, hydratedScoring)
                ? reconcileDraftAllocationWithCases(
                    alloc,
                    hydratedCases,
                    hydratedDonations,
                    hydratedScoring
                  )
                : alloc;
          }
          return updated;
        });
      }

      const savedNotes = localStorage.getItem(STORAGE_KEYS.CASE_NOTES);
      if (savedNotes) {
        try {
          const parsed = JSON.parse(savedNotes);
          if (Array.isArray(parsed)) {
            setCaseNotes(parsed);
          }
        } catch (err) {
          console.warn('Failed to parse case notes:', err);
        }
      }

      const savedProfiles = localStorage.getItem(STORAGE_KEYS.RESEARCHER_PROFILES);
      const savedResearchers = localStorage.getItem(STORAGE_KEYS.RESEARCHERS);
      if (savedProfiles) {
        try {
          const parsedProfiles = JSON.parse(savedProfiles);
          if (Array.isArray(parsedProfiles) && parsedProfiles.length > 0) {
            const normalizedProfiles: ResearcherProfile[] = parsedProfiles.map(
              (p: ResearcherProfile) => ({
                ...p,
                status: p.status === 'inactive' ? 'inactive' : 'active',
              })
            );
            const knownNames = new Set(normalizedProfiles.map((p) => p.name.trim()));
            buildInitialResearcherProfiles().forEach((seedProfile) => {
              if (!knownNames.has(seedProfile.name.trim())) {
                knownNames.add(seedProfile.name.trim());
                normalizedProfiles.push(seedProfile);
              }
            });
            setResearcherProfiles(normalizedProfiles);
          }
        } catch (err) {
          console.warn('Failed to parse researcher profiles:', err);
        }
      } else if (savedResearchers) {
        try {
          const parsed = JSON.parse(savedResearchers);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const baseProfiles = buildInitialResearcherProfiles();
            const knownNames = new Set(baseProfiles.map((p) => p.name.trim()));
            parsed.forEach((rawName: string, idx: number) => {
              const trimmed = (rawName || '').trim();
              if (trimmed && !knownNames.has(trimmed)) {
                knownNames.add(trimmed);
                baseProfiles.push({
                  id: `res-migrated-${idx}`,
                  name: trimmed,
                  roleTitle: 'باحث ميداني معتمد',
                  phone: 'غير مسجل',
                  email: 'غير مسجل',
                  assignedDistricts: ['نطاق عام'],
                  joinedDate: new Date().toISOString().split('T')[0],
                  totalVisitsConducted: 0,
                  activeAssignedCasesCount: 0,
                  pendingVisitsCount: 0,
                  completionRate: 100,
                  bio: 'باحث ميداني معتمد لمتابعة الأسر المستحقة وتوثيق الزيارات الدورية في منظومة إحسان.',
                  status: 'active',
                });
              }
            });
            setResearcherProfiles(baseProfiles);
          }
        } catch (err) {
          console.warn('Failed to parse researchers:', err);
        }
      }

      const savedDeliveredCustody = localStorage.getItem(STORAGE_KEYS.DELIVERED_CUSTODY);
      if (savedDeliveredCustody !== null) {
        try {
          const parsed = JSON.parse(savedDeliveredCustody);
          if (Array.isArray(parsed)) {
            const validIds = parsed.filter((id): id is string => typeof id === 'string');
            setDeliveredCustodyIds(Array.from(new Set(validIds)));
          }
        } catch (err) {
          console.warn('Failed to parse delivered custody IDs:', err);
        }
      }

      const savedDeliveryDates = localStorage.getItem(STORAGE_KEYS.DELIVERY_DATES);
      if (savedDeliveryDates !== null) {
        try {
          const parsed = JSON.parse(savedDeliveryDates);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            const sanitized: Record<string, string> = {};
            for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
              if (typeof v === 'string' && v.trim()) {
                sanitized[k] = v.trim();
              }
            }
            setDeliveredDates(sanitized);
          }
        } catch (err) {
          console.warn('Failed to parse delivery dates:', err);
        }
      } else {
        setDeliveredDates(INITIAL_SEED_DELIVERED_DATES);
      }

      const savedBranding = localStorage.getItem(STORAGE_KEYS.ORGANIZATION_BRANDING);
      if (savedBranding) {
        try {
          const parsed = JSON.parse(savedBranding);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            setOrganizationBranding({
              associationName:
                typeof parsed.associationName === 'string'
                  ? parsed.associationName
                  : DEFAULT_ORGANIZATION_BRANDING.associationName,
              registrationNumber:
                typeof parsed.registrationNumber === 'string'
                  ? parsed.registrationNumber
                  : DEFAULT_ORGANIZATION_BRANDING.registrationNumber,
              governorateOrBranch:
                typeof parsed.governorateOrBranch === 'string'
                  ? parsed.governorateOrBranch
                  : DEFAULT_ORGANIZATION_BRANDING.governorateOrBranch,
            });
          }
        } catch (err) {
          console.warn('Failed to parse organization branding:', err);
        }
      }
    } catch (e) {
      console.warn('Failed to restore from localStorage:', e);
    } finally {
      setIsHydrated(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist state to localStorage only after hydration is complete
  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.CASES, JSON.stringify(cases));
    } catch (e) {
      console.warn('Failed to save cases to localStorage:', e);
    }
  }, [cases, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.DONATIONS, JSON.stringify(donations));
    } catch (e) {
      console.warn('Failed to save donations to localStorage:', e);
    }
  }, [donations, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.VISITS, JSON.stringify(visits));
    } catch (e) {
      console.warn('Failed to save visits to localStorage:', e);
    }
  }, [visits, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.ALLOCATIONS, JSON.stringify(allocations));
    } catch (e) {
      console.warn('Failed to save allocations to localStorage:', e);
    }
  }, [allocations, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.AUDIT, JSON.stringify(auditLogs));
    } catch (e) {
      console.warn('Failed to save audit logs to localStorage:', e);
    }
  }, [auditLogs, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.SCORING, JSON.stringify(scoringConfig));
    } catch (e) {
      console.warn('Failed to save scoring config to localStorage:', e);
    }
  }, [scoringConfig, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.CHRONIC_DISEASES, JSON.stringify(chronicDiseases));
    } catch (e) {
      console.warn('Failed to save chronic diseases to localStorage:', e);
    }
  }, [chronicDiseases, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.NEED_REASONS, JSON.stringify(needReasons));
    } catch (e) {
      console.warn('Failed to save need reasons to localStorage:', e);
    }
  }, [needReasons, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.REFERRAL_SOURCES, JSON.stringify(referralSources));
    } catch (e) {
      console.warn('Failed to save referral sources to localStorage:', e);
    }
  }, [referralSources, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.CASE_NOTES, JSON.stringify(caseNotes));
    } catch (e) {
      console.warn('Failed to save case notes to localStorage:', e);
    }
  }, [caseNotes, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.RESEARCHER_PROFILES, JSON.stringify(researcherProfiles));
      localStorage.setItem(STORAGE_KEYS.RESEARCHERS, JSON.stringify(researchers));
    } catch (e) {
      console.warn('Failed to save researcher profiles to localStorage:', e);
    }
  }, [researcherProfiles, researchers, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.DELIVERED_CUSTODY, JSON.stringify(deliveredCustodyIds));
    } catch (e) {
      console.warn('Failed to save delivered custody IDs to localStorage:', e);
    }
  }, [deliveredCustodyIds, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.DELIVERY_DATES, JSON.stringify(deliveredDates));
    } catch (e) {
      console.warn('Failed to save delivery dates to localStorage:', e);
    }
  }, [deliveredDates, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEYS.ORGANIZATION_BRANDING,
        JSON.stringify(organizationBranding)
      );
    } catch (e) {
      console.warn('Failed to save organization branding to localStorage:', e);
    }
  }, [organizationBranding, isHydrated]);
}
