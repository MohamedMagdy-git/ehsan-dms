// ============================================================
//  منظومة إحسان — محرك الاستمارة الميدانية وحساب الأولوية
//  الملف: lib/researcher/intake-engine.ts
// ============================================================

import {
  PriorityLevel,
  AidReason,
  AidType,
  AidFrequency,
  MaritalStatus,
  EducationLevel,
  ChildEducationStatus,
  WorkCapacityHead,
  WorkCapacityChild,
  WorkCapacityOther,
  FamilyRelation,
  HousingType,
  AssetType,
  HealthCoverage,
  DiseaseType,
} from '@/types/field-case';

export type QuestionType =
  | 'text'
  | 'tel'
  | 'number'
  | 'long'
  | 'nid'
  | 'address'
  | 'single'
  | 'multi'
  | 'yesno'
  | 'stepper'
  | 'names'
  | 'grid'
  | 'upload'
  | 'priority';

export type Answers = Record<string, unknown>;

export interface Question {
  id: string;
  section: string;
  type: QuestionType;
  label: string;
  required?: boolean;
  opts?: string[];
  docs?: string[];
  who?: string;
  placeholder?: string;
  unit?: string;
  exclusive?: string;
  n?: number;
}

const num = (v: unknown): number => {
  const parsed = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
};

const strArr = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];

const ageFromNid = (v: unknown): number | null => {
  const s = typeof v === 'string' ? v.replace(/\s+/g, '') : '';
  if (!/^[23]\d{13}$/.test(s)) return null;
  const year = (s[0] === '2' ? 1900 : 2000) + Number(s.slice(1, 3));
  const month = Number(s.slice(3, 5));
  const day = Number(s.slice(5, 7));
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const now = new Date();
  let age = now.getFullYear() - year;
  if (now.getMonth() + 1 < month || (now.getMonth() + 1 === month && now.getDate() < day)) {
    age -= 1;
  }
  return age >= 0 && age <= 120 ? age : null;
};

const illnessBlock = (prefix: string, section: string, who: string): Question[] => [
  { id: `${prefix}_diseases`, section, type: 'multi', label: `نوع المرض أو الإعاقة (${who})`, opts: Object.values(DiseaseType), who, required: true },
  { id: `${prefix}_ill_desc`, section, type: 'long', label: `وصف الحالة المرضية (${who})`, who },
  { id: `${prefix}_ill_cost`, section, type: 'number', label: `تكلفة العلاج الشهرية (${who})`, unit: 'جنيه/شهر', who },
  { id: `${prefix}_ill_coverage`, section, type: 'single', label: `التغطية الصحية (${who})`, opts: Object.values(HealthCoverage), who },
  { id: `${prefix}_ill_docs`, section, type: 'upload', label: `المستندات الطبية (${who})`, docs: ['تقرير طبي حديث', 'روشتة العلاج', 'تحاليل وأشعة'], who },
];

export function buildQuestions(a: Answers): Question[] {
  const qs: Question[] = [];

  // 1. أسباب المساعدة
  const s1 = 'أسباب المساعدة';
  qs.push(
    { id: 'aid_reasons', section: s1, type: 'multi', label: 'أسباب طلب المساعدة', opts: Object.values(AidReason), required: true },
    {
      id: 'referral_source',
      section: s1,
      type: 'long',
      label: 'جهة أو طريقة الترشيح',
      placeholder: 'مثال: رشّحها إمام مسجد النور، أو أبلغ عنها أحد الجيران',
    },
  );

  // 2. عائل الأسرة
  const s2 = 'عائل الأسرة';
  qs.push(
    { id: 'head_name', section: s2, type: 'text', label: 'الاسم الرباعي لعائل الأسرة', required: true },
    { id: 'head_nid', section: s2, type: 'nid', label: 'الرقم القومي للعائل', required: true },
    { id: 'head_phone', section: s2, type: 'tel', label: 'رقم الهاتف', required: true },
    { id: 'head_marital', section: s2, type: 'single', label: 'الحالة الاجتماعية', opts: Object.values(MaritalStatus), required: true },
  );
  if (a.head_marital === MaritalStatus.Widowed || a.head_marital === MaritalStatus.Divorced) {
    qs.push({ id: 'head_civil_doc', section: s2, type: 'upload', label: 'شهادة الوفاة أو قسيمة الطلاق', docs: ['شهادة الوفاة أو قسيمة الطلاق'], who: 'عائل الأسرة' });
  }
  qs.push(
    { id: 'head_education', section: s2, type: 'single', label: 'المستوى التعليمي', opts: Object.values(EducationLevel), required: true },
    { id: 'head_work', section: s2, type: 'single', label: 'القدرة على العمل', opts: Object.values(WorkCapacityHead), required: true },
    { id: 'head_job', section: s2, type: 'text', label: 'المهنة الحالية' },
    { id: 'head_docs', section: s2, type: 'upload', label: 'مستندات عائل الأسرة', docs: ['صورة البطاقة (أمام)', 'صورة البطاقة (خلف)', 'شهادة الميلاد'], who: 'عائل الأسرة' },
    { id: 'head_ill', section: s2, type: 'yesno', label: 'هل يعاني عائل الأسرة من مرض مزمن؟', required: true },
  );
  if (a.head_ill === true) qs.push(...illnessBlock('head', s2, 'عائل الأسرة'));

  // 3. الأبناء
  const s3 = 'الأبناء';
  const childCount = Math.min(12, Math.floor(num(a.children_count)));
  const childNames = strArr(a.children_names);
  qs.push({ id: 'children_count', section: s3, type: 'stepper', label: 'عدد الأبناء', n: 12, unit: 'أبناء' });
  if (childCount > 0) {
    qs.push({ id: 'children_names', section: s3, type: 'names', label: 'أسماء الأبناء', n: childCount });
    for (let i = 0; i < childCount; i++) {
      const who = childNames[i]?.trim() || `الابن ${i + 1}`;
      const p = `child_${i}`;
      const age = ageFromNid(a[`${p}_nid`]);
      qs.push(
        { id: `${p}_nid`, section: s3, type: 'nid', label: `الرقم القومي (${who})`, who },
        { id: `${p}_edu`, section: s3, type: 'single', label: `الحالة التعليمية (${who})`, opts: Object.values(ChildEducationStatus), who, required: true },
      );
      if (age !== null && age >= 18) {
        qs.push({ id: `${p}_marital`, section: s3, type: 'single', label: `الحالة الاجتماعية (${who})`, opts: Object.values(MaritalStatus), who });
      }
      qs.push(
        { id: `${p}_work`, section: s3, type: 'single', label: `الحالة العملية (${who})`, opts: Object.values(WorkCapacityChild), who },
        { id: `${p}_docs`, section: s3, type: 'upload', label: `إثبات الشخصية (${who})`, docs: ['بطاقة الرقم القومي أو شهادة الميلاد'], who },
        { id: `${p}_ill`, section: s3, type: 'yesno', label: `هل يعاني (${who}) من مرض مزمن؟`, who },
      );
      if (a[`${p}_ill`] === true) qs.push(...illnessBlock(p, s3, who));
    }
  }

  // 4. أفراد آخرون
  const s4 = 'أفراد آخرون';
  const otherCount = Math.min(10, Math.floor(num(a.other_count)));
  const otherNames = strArr(a.other_names);
  qs.push({ id: 'other_count', section: s4, type: 'stepper', label: 'عدد التابعين الآخرين بالأسرة', n: 10, unit: 'أفراد' });
  if (otherCount > 0) {
    qs.push({ id: 'other_names', section: s4, type: 'names', label: 'أسماء التابعين الآخرين', n: otherCount });
    for (let i = 0; i < otherCount; i++) {
      const who = otherNames[i]?.trim() || `التابع ${i + 1}`;
      const p = `other_${i}`;
      qs.push(
        { id: `${p}_relation`, section: s4, type: 'single', label: `صلة القرابة (${who})`, opts: Object.values(FamilyRelation), who, required: true },
        { id: `${p}_nid`, section: s4, type: 'nid', label: `الرقم القومي (${who})`, who },
        { id: `${p}_marital`, section: s4, type: 'single', label: `الحالة الاجتماعية (${who})`, opts: Object.values(MaritalStatus), who },
        { id: `${p}_work`, section: s4, type: 'single', label: `القدرة على العمل (${who})`, opts: Object.values(WorkCapacityOther), who },
        { id: `${p}_docs`, section: s4, type: 'upload', label: `إثبات الشخصية (${who})`, docs: ['بطاقة الرقم القومي أو شهادة الميلاد'], who },
        { id: `${p}_ill`, section: s4, type: 'yesno', label: `هل يعاني (${who}) من مرض مزمن؟`, who },
      );
      if (a[`${p}_ill`] === true) qs.push(...illnessBlock(p, s4, who));
    }
  }

  // 5. السكن والدخل
  const s5 = 'السكن والدخل';
  const isRent = a.housing_type === HousingType.OldRent || a.housing_type === HousingType.NewRent;
  const assets = strArr(a.assets);
  const hasRealAssets = assets.some((x) => x !== AssetType.None);
  qs.push(
    { id: 'address', section: s5, type: 'address', label: 'العنوان التفصيلي والموقع', required: true },
    { id: 'housing_type', section: s5, type: 'single', label: 'نوع السكن', opts: Object.values(HousingType), required: true },
  );
  if (isRent) qs.push({ id: 'rent', section: s5, type: 'number', label: 'قيمة الإيجار الشهري', unit: 'جنيه/شهر', required: true });
  qs.push(
    { id: 'housing_desc', section: s5, type: 'long', label: 'وصف السكن والمرافق' },
    { id: 'income', section: s5, type: 'number', label: 'الدخل الشهري الثابت', unit: 'جنيه/شهر', required: true },
    { id: 'income_extra', section: s5, type: 'number', label: 'دخل إضافي أو مساعدات أخرى', unit: 'جنيه/شهر' },
    { id: 'income_desc', section: s5, type: 'text', label: 'مصادر وتفاصيل الدخل' },
    { id: 'has_expat', section: s5, type: 'yesno', label: 'هل يوجد مغترب من الأسرة؟' },
  );
  if (a.has_expat === true) {
    qs.push({ id: 'expat_details', section: s5, type: 'grid', label: 'بيانات المغتربين', opts: ['اسم الشخص', 'التفاصيل'] });
  }
  qs.push({ id: 'has_debts', section: s5, type: 'yesno', label: 'هل توجد ديون أو أقساط شهرية؟' });
  if (a.has_debts === true) {
    qs.push(
      { id: 'debts', section: s5, type: 'number', label: 'قيمة الديون الشهرية', unit: 'جنيه/شهر' },
      { id: 'debts_desc', section: s5, type: 'long', label: 'تفاصيل الديون' },
    );
  }
  qs.push({ id: 'assets', section: s5, type: 'multi', label: 'الممتلكات والأصول', opts: Object.values(AssetType), exclusive: AssetType.None });
  if (hasRealAssets) qs.push({ id: 'assets_desc', section: s5, type: 'long', label: 'تفاصيل الممتلكات والأصول' });

  // 6. التقييم
  const s6 = 'التقييم';
  qs.push(
    { id: 'aid_type', section: s6, type: 'single', label: 'نوع المساعدة المطلوبة', opts: Object.values(AidType), required: true },
    { id: 'aid_freq', section: s6, type: 'single', label: 'دورية الصرف', opts: Object.values(AidFrequency), required: true },
  );
  if (a.aid_type === AidType.Financial) {
    qs.push({ id: 'requested_amount', section: s6, type: 'number', label: 'القيمة المقترحة للمساعدة', unit: 'جنيه' });
  }
  qs.push(
    { id: 'aid_desc', section: s6, type: 'long', label: 'تفاصيل المساعدة' },
    { id: 'summary', section: s6, type: 'long', label: 'ملخص البحث الميداني', required: true },
    { id: 'priority', section: s6, type: 'priority', label: 'درجة الأولوية المقترحة', n: 5, required: true },
  );

  return qs;
}

export function suggestPriority(a: Answers): { priority: PriorityLevel; gap: number } {
  const isRent = a.housing_type === HousingType.OldRent || a.housing_type === HousingType.NewRent;
  const rent = isRent ? num(a.rent) : 0;
  const debts = a.has_debts === true ? num(a.debts) : 0;
  const childCount = Math.min(12, Math.floor(num(a.children_count)));
  const otherCount = Math.min(10, Math.floor(num(a.other_count)));

  let illCosts = a.head_ill === true ? num(a.head_ill_cost) : 0;
  let illCount = a.head_ill === true ? 1 : 0;
  for (let i = 0; i < childCount; i++) {
    if (a[`child_${i}_ill`] === true) { illCosts += num(a[`child_${i}_ill_cost`]); illCount += 1; }
  }
  for (let i = 0; i < otherCount; i++) {
    if (a[`other_${i}_ill`] === true) { illCosts += num(a[`other_${i}_ill_cost`]); illCount += 1; }
  }

  const gap = Math.round(rent + debts + illCosts - num(a.income) - num(a.income_extra));
  const reasons = strArr(a.aid_reasons);
  let score = 1;
  if (gap >= 3000) score += 2;
  else if (gap >= 1000) score += 1;
  if (illCount >= 2 || illCosts >= 1000) score += 1;
  if (
    reasons.includes(AidReason.Orphans) ||
    a.head_work === WorkCapacityHead.UnableIllness ||
    a.head_work === WorkCapacityHead.UnableOldAge ||
    a.head_marital === MaritalStatus.Widowed
  ) {
    score += 1;
  }

  const priority = Math.max(1, Math.min(5, score)) as PriorityLevel;
  return { priority, gap };
}
