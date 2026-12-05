import type { PriorityLevel, UnifiedMobileSurveyData } from '@/types';
import type { SurveyPushQuestionFn } from './types';

function formatPriorityRatingLabel(rating?: 1 | 2 | 3 | 4 | 5 | null, fallback?: PriorityLevel): string {
  if (rating === 5) return '5 — حرجة جداً';
  if (rating === 4) return '4 — عاجلة';
  if (rating === 3) return '3 — متوسطة';
  if (rating === 2) return '2 — منخفضة';
  if (rating === 1) return '1 — مستقرة';
  if (fallback === 'critical') return '5 — حرجة جداً';
  if (fallback === 'high') return '4 — عاجلة';
  if (fallback === 'medium') return '3 — متوسطة';
  return rating === null || rating === undefined ? 'غير محدد' : '2 — منخفضة';
}

export function appendSections5To6Questions(
  ms: UnifiedMobileSurveyData,
  fallbackPriority: PriorityLevel | undefined,
  pushQuestion: SurveyPushQuestionFn
) {
  // خامساً: السكن والدخل والالتزامات والأملاك
  pushQuestion({
    key: 's5_address_gps',
    fieldId: 'field-s5-detailed-address',
    sectionId: 'section5_housing_financials',
    question: 'العنوان بالتفصيل والموقع الجغرافي (GPS)',
    missingLabel: 'إدخال العنوان بالتفصيل',
    hasValue: ms.section5.detailedAddress.trim().length > 0,
    answerText: ms.section5.detailedAddress.trim(),
    answerDetail: ms.section5.gpsLocation
      ? `إحداثيات الموقع الجغرافي: (${ms.section5.gpsLocation.lat}, ${ms.section5.gpsLocation.lng})`
      : 'لم يُسجّل موقع GPS',
  });

  const housingDocsNames = (ms.section5.housingDocuments || [])
    .map((d) => d.name)
    .filter(Boolean);
  const housingDetailParts = [
    ms.section5.housingUtilities?.length
      ? `المرافق والتجهيزات: ${ms.section5.housingUtilities.join(' · ')}`
      : '',
    housingDocsNames.length > 0
      ? `مستندات السكن المرفقة: ${housingDocsNames.join(' · ')}`
      : '',
  ].filter(Boolean);

  pushQuestion({
    key: 's5_housing_type',
    fieldId: 'field-s5-housing-type',
    sectionId: 'section5_housing_financials',
    question: 'ما نوع السكن؟',
    missingLabel: 'تحديد نوع السكن',
    hasValue: ms.section5.housingType.trim().length > 0,
    answerText: ms.section5.housingType,
    answerDetail:
      housingDetailParts.length > 0 ? housingDetailParts.join(' | ') : undefined,
  });

  const isRent =
    ms.section5.housingType === 'إيجار قديم' || ms.section5.housingType === 'إيجار جديد';
  if (isRent) {
    const rentVal = Number(ms.section5.monthlyRentAmount) || 0;
    pushQuestion({
      key: 's5_monthly_rent',
      fieldId: 'field-s5-monthly-rent',
      sectionId: 'section5_housing_financials',
      question: 'كم الإيجار الشهري؟ (ج.م)',
      missingLabel: 'تحديد قيمة الإيجار الشهري',
      hasValue: rentVal > 0,
      answerText: rentVal > 0 ? `${rentVal.toLocaleString('en-US')} ج.م / شهرياً` : '',
    });
  }

  pushQuestion({
    key: 's5_housing_description',
    fieldId: 'field-s5-housing-description',
    sectionId: 'section5_housing_financials',
    question: 'صف السكن',
    missingLabel: 'كتابة وصف حالة السكن',
    hasValue: ms.section5.housingDescription.trim().length > 0,
    answerText: ms.section5.housingDescription.trim(),
  });

  const incomeCardsText = (ms.section5.incomeSourceItems || [])
    .filter((i) => i.monthlyAmount > 0)
    .map((i) => `${i.kind === 'مصدر دخل آخر' && i.customLabel ? i.customLabel : i.kind}: ${i.monthlyAmount.toLocaleString('en-US')} ج.م`)
    .join(' · ');

  pushQuestion({
    key: 's5_income_sources',
    fieldId: 'field-s5-income-sources',
    sectionId: 'section5_housing_financials',
    question: 'الدخل الشهري الأساسي والإضافي ومصادره',
    missingLabel: 'توضيح مصادر الدخل الشهري للأسرة',
    hasValue:
      ms.section5.incomeSourcesDescription.trim().length > 0 ||
      (ms.section5.incomeSourceItems?.some((i) => i.monthlyAmount > 0) ?? false),
    answerText: `الدخل الأساسي: ${(
      Number(ms.section5.basicMonthlyIncome) || 0
    ).toLocaleString('en-US')} ج.م · الدخل الإضافي: ${(
      Number(ms.section5.additionalMonthlyIncome) || 0
    ).toLocaleString('en-US')} ج.م`,
    answerDetail:
      [
        incomeCardsText ? `تفصيل المصادر: ${incomeCardsText}` : '',
        ms.section5.incomeSourcesDescription.trim()
          ? `مصادر الدخل: ${ms.section5.incomeSourcesDescription.trim()}`
          : '',
      ]
        .filter(Boolean)
        .join(' | ') || undefined,
  });

  const firstEmptyExpat = ms.section5.expatMembers.find((ex) => ex.expatSituationDescription.trim().length === 0);
  const expatsValid =
    ms.section5.hasExpatMember === false ||
    (ms.section5.hasExpatMember === true && ms.section5.expatMembers.length > 0 && !firstEmptyExpat);
  pushQuestion({
    key: 's5_expat_members',
    fieldId:
      ms.section5.hasExpatMember === null || ms.section5.hasExpatMember === undefined
        ? 'field-s5-has-expat'
        : ms.section5.expatMembers.length === 0 || !firstEmptyExpat
          ? 'field-s5-expat-members'
          : `field-s5-expat-${firstEmptyExpat.memberId}`,
    sectionId: 'section5_housing_financials',
    question: 'هل يوجد فرد من الأسرة مغترب؟ (يعمل في محافظة أخرى أو خارج البلاد)',
    missingLabel:
      ms.section5.hasExpatMember === null || ms.section5.hasExpatMember === undefined
        ? 'تحديد هل يوجد فرد مغترب بالأسرة (نعم / لا)'
        : 'استكمال بيانات الفرد المغترب بالأسرة',
    hasValue: expatsValid,
    answerText:
      ms.section5.hasExpatMember === null || ms.section5.hasExpatMember === undefined
        ? ''
        : ms.section5.hasExpatMember
          ? `نعم (${ms.section5.expatMembers.length} فرد مغترب)`
          : 'لا يوجد فرد مغترب',
    subItems: ms.section5.hasExpatMember
      ? ms.section5.expatMembers.map((ex) => `${ex.memberName} (${ex.memberRelation}): ${ex.expatSituationDescription.trim() || 'لم يُكتب وصف وضعه في الغربة'}`)
      : undefined,
  });

  const debtsAmt = Number(ms.section5.monthlyDebtsAmount) || 0;
  const debtsValid = debtsAmt === 0 || ms.section5.debtsDescription.trim().length > 0;
  pushQuestion({
    key: 's5_debts_installments',
    fieldId: 'field-s5-debts-description',
    sectionId: 'section5_housing_financials',
    question: 'الأقساط والديون الشهرية ووصفها',
    missingLabel: 'كتابة توصيف الأقساط والديون الشهرية',
    hasValue: debtsValid,
    answerText:
      debtsAmt === 0
        ? '0 ج.م (لا توجد أقساط أو ديون شهرية)'
        : `${debtsAmt.toLocaleString('en-US')} ج.م / شهرياً`,
    answerDetail: ms.section5.debtsDescription.trim() || undefined,
  });

  const hasNonNoneAssets =
    ms.section5.ownedAssets.length > 0 && !ms.section5.ownedAssets.includes('لا يوجد');
  const assetsValid =
    ms.section5.ownedAssets.includes('لا يوجد') ||
    (hasNonNoneAssets && ms.section5.assetsDescription.trim().length > 0);

  pushQuestion({
    key: 's5_owned_assets',
    fieldId: hasNonNoneAssets ? 'field-s5-assets-description' : 'field-s5-owned-assets',
    sectionId: 'section5_housing_financials',
    question: 'هل تمتلك الأسرة أياً من التالي؟ (الأملاك والأصول)',
    missingLabel: hasNonNoneAssets ? 'كتابة توصيف أملاك الأسرة' : 'تأكيد حصر أملاك الأسرة',
    hasValue: assetsValid,
    answerText: ms.section5.ownedAssets.join(' · ') || 'غير محدد',
    answerDetail: hasNonNoneAssets
      ? ms.section5.assetsDescription.trim()
        ? `وصف الأملاك: ${ms.section5.assetsDescription.trim()}`
        : undefined
      : undefined,
  });

  // سادساً: التقييم والمساعدة المطلوبة
  const isFinancialAid = ms.section6.requestedAidKind === 'مادية';
  const aidAmountVal = isFinancialAid
    ? Number(ms.section6.proposedFinancialAmount) || 0
    : Number(ms.section6.estimatedInKindValue) || 0;
  const inKindFreqLabel =
    ms.section6.financialAidFrequency === 'بشكل دوري' ? 'بشكل دوري' : 'مرة واحدة / موسمي';
  pushQuestion({
    key: 's6_requested_aid',
    fieldId: !ms.section6.requestedAidKind
      ? 'field-s6-aid-kind'
      : isFinancialAid ? 'field-s6-proposed-financial-amount' : 'field-s6-estimated-in-kind-value',
    sectionId: 'section6_evaluation',
    question: 'ما نوع المساعدة المطلوبة؟ والمبلغ / القيمة التقديرية',
    missingLabel: 'تحديد نوع ومبلغ المساعدة المطلوبة',
    hasValue: isFinancialAid ? aidAmountVal > 0 : ms.section6.requestedAidKind === 'عينية',
    answerText: !ms.section6.requestedAidKind
      ? ''
      : isFinancialAid
        ? `مساعدة مادية (${ms.section6.financialAidFrequency || 'بشكل دوري'}) — المبلغ المقترح: ${aidAmountVal.toLocaleString('en-US')} ج.م`
        : aidAmountVal > 0
          ? `مساعدة عينية (${inKindFreqLabel}) — القيمة التقديرية: ${aidAmountVal.toLocaleString('en-US')} ج.م`
          : `مساعدة عينية (${inKindFreqLabel})`,
    answerDetail: ms.section6.recommendedSupportPackages?.length
      ? `حزمة التدخل المقترحة: ${ms.section6.recommendedSupportPackages.join(' · ')}`
      : undefined,
  });

  pushQuestion({
    key: 's6_need_description',
    fieldId: 'field-s6-need-description',
    sectionId: 'section6_evaluation',
    question: 'صف الاحتياج',
    missingLabel: 'كتابة وصف الاحتياج',
    hasValue: ms.section6.needDescription.trim().length > 0,
    answerText: ms.section6.needDescription.trim(),
  });

  pushQuestion({
    key: 's6_case_summary',
    fieldId: 'field-s6-case-summary',
    sectionId: 'section6_evaluation',
    question: 'ملخص وصف الحالة',
    missingLabel: 'كتابة ملخص وصف الحالة',
    hasValue: ms.section6.caseSummaryDescription.trim().length > 0,
    answerText: ms.section6.caseSummaryDescription.trim(),
  });

  pushQuestion({
    key: 's6_additional_notes',
    fieldId: 'field-s6-additional-notes',
    sectionId: 'section6_evaluation',
    question: 'ملاحظات وتفاصيل إضافية',
    isOptional: true,
    hasValue: ms.section6.additionalNotes.trim().length > 0,
    answerText: ms.section6.additionalNotes.trim(),
  });

  pushQuestion({
    key: 's6_priority_rating',
    fieldId: 'field-s6-priority-rating',
    sectionId: 'section6_evaluation',
    question: 'تصنيف أولوية الحالة',
    missingLabel: 'تحديد تصنيف أولوية الحالة',
    hasValue: Boolean(ms.section6.priorityRating),
    answerText: formatPriorityRatingLabel(ms.section6.priorityRating, fallbackPriority),
  });
}
