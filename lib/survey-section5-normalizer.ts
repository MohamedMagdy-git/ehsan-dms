import type { SurveySection5HousingFinancials } from '@/types';
import {
  cleanSurveyStr,
  normalizeAssets,
  normalizeHousingType,
} from './survey-field-normalizers';

const PRIMARY_LEGACY_KINDS = new Set([
  'معاش تكافل وكرامة',
  'راتب شهري منتظم',
  'معاش تأميني / تقاعد',
]);

export function normalizeSurveySection5(
  rawSection5: SurveySection5HousingFinancials | undefined,
  preserveEmpty: boolean
): SurveySection5HousingFinancials {
  const s5 = (rawSection5 || {}) as unknown as Record<string, unknown>;
  const resolvedHousingType =
    preserveEmpty && !cleanSurveyStr(rawSection5?.housingType)
      ? ''
      : normalizeHousingType(rawSection5?.housingType);
  const isRent =
    resolvedHousingType === 'إيجار قديم' || resolvedHousingType === 'إيجار جديد';

  const legacyItems = Array.isArray(s5.incomeSourceItems)
    ? (s5.incomeSourceItems as Array<{
        kind?: string;
        customLabel?: string;
        monthlyAmount?: number;
      }>)
    : [];
  const legacyBasicText = legacyItems
    .filter((i) => i.kind && PRIMARY_LEGACY_KINDS.has(i.kind))
    .map((i) => i.kind)
    .join(' · ');
  const legacyExtraText = legacyItems
    .filter((i) => i.kind && !PRIMARY_LEGACY_KINDS.has(i.kind))
    .map((i) => (i.kind === 'مصدر دخل آخر' && i.customLabel ? i.customLabel : i.kind))
    .join(' · ');

  const existingDesc = cleanSurveyStr(rawSection5?.incomeSourcesDescription);
  const basicMonthlyIncome = Math.max(0, Number(rawSection5?.basicMonthlyIncome) || 0);
  const additionalMonthlyIncome = Math.max(0, Number(rawSection5?.additionalMonthlyIncome) || 0);

  const basicIncomeDescription =
    cleanSurveyStr(rawSection5?.basicIncomeDescription) ||
    legacyBasicText ||
    (basicMonthlyIncome > 0 && !rawSection5?.additionalIncomeDescription ? existingDesc : '');
  const additionalIncomeDescription =
    cleanSurveyStr(rawSection5?.additionalIncomeDescription) ||
    legacyExtraText ||
    (additionalMonthlyIncome > 0 && basicMonthlyIncome === 0 ? existingDesc : '');

  const combinedIncomeDesc =
    [basicIncomeDescription, additionalIncomeDescription].filter(Boolean).join(' + ') ||
    existingDesc;

  const rawAssets = rawSection5?.ownedAssets;
  const ownedAssets =
    preserveEmpty && (!Array.isArray(rawAssets) || rawAssets.length === 0)
      ? []
      : normalizeAssets(rawAssets);

  return {
    detailedAddress: cleanSurveyStr(rawSection5?.detailedAddress),
    gpsLocation: rawSection5?.gpsLocation ?? null,
    housingType: resolvedHousingType,
    monthlyRentAmount: isRent ? Math.max(0, Number(rawSection5?.monthlyRentAmount) || 0) : 0,
    housingDescription: cleanSurveyStr(rawSection5?.housingDescription),
    basicMonthlyIncome,
    basicIncomeDescription,
    additionalMonthlyIncome,
    additionalIncomeDescription,
    expenseItems: Array.isArray(rawSection5?.expenseItems)
      ? rawSection5.expenseItems.map((item) => ({
          kind: item.kind,
          monthlyAmount:
            !isRent && item.kind === 'إيجار السكن الشهري'
              ? 0
              : Math.max(0, Number(item.monthlyAmount) || 0),
        }))
      : undefined,
    incomeSourcesDescription: combinedIncomeDesc,
    hasExpatMember:
      preserveEmpty &&
      (rawSection5?.hasExpatMember === null || rawSection5?.hasExpatMember === undefined)
        ? null
        : Boolean(rawSection5?.hasExpatMember),
    expatMembers: Array.isArray(rawSection5?.expatMembers) ? rawSection5.expatMembers : [],
    monthlyDebtsAmount: Math.max(0, Number(rawSection5?.monthlyDebtsAmount) || 0),
    debtsDescription: cleanSurveyStr(rawSection5?.debtsDescription),
    ownedAssets,
    assetsDescription: cleanSurveyStr(rawSection5?.assetsDescription),
  };
}
