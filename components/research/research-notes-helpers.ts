import type { AuthUser, BeneficiaryCase, CaseNote } from '@/types';
import { canUserReadCaseNote } from '@/lib/researcher-relations';

type SanitizableNoteEntry =
  | string
  | (Partial<CaseNote> & { text?: string; content?: string });

/**
 * احتساب عدد الملاحظات الفعلية غير الفارغة بعد استبعاد النصوص والمسافات الخالية
 */
export function countSanitizedNotes(notes: unknown): number {
  if (Array.isArray(notes)) {
    return notes.filter((n: SanitizableNoteEntry) =>
      typeof n === 'string'
        ? n.trim().length > 0
        : Boolean(n?.text?.trim() || n?.content?.trim())
    ).length;
  }

  return typeof notes === 'string' && notes.trim().length > 0 ? 1 : 0;
}

export function getAccessibleCaseNotesCount(
  caseId: string,
  caseNotes: CaseNote[],
  user: AuthUser
): number {
  const accessibleEntries = caseNotes.filter(
    (note) => note.caseId === caseId && canUserReadCaseNote(note, user)
  );
  return countSanitizedNotes(accessibleEntries);
}

export function formatNotesCountLabel(count: number): string {
  if (count <= 0) return '0 ملاحظة';
  if (count === 1) return '1 ملاحظة';
  if (count === 2) return 'ملاحظتان';
  return `${count} ملاحظات`;
}

export function getResearcherInitial(name?: string): string {
  if (!name) return 'ب';
  const cleaned = name.replace(/^(أ\.|م\.|د\.)\s*/u, '').trim();
  return cleaned.charAt(0) || name.charAt(0) || 'ب';
}

export function getCasePrimaryCategoryTag(c: BeneficiaryCase): string {
  const intakeMatch = c.notes?.match(/\[طلب جديد - الاحتياج:\s*([^\]]+)\]/u);
  const rawType = [
    c.recommendedAssistanceType,
    c.surveyAnswers?.mobileSurvey?.section6?.needDescription,
    intakeMatch?.[1],
  ]
    .filter(Boolean)
    .join(' ');

  if (
    c.vulnerability?.isOrphanHousehold ||
    (c.vulnerability?.orphanCount ?? 0) > 0 ||
    /أيتام|يتيم/u.test(rawType)
  ) {
    return 'أيتام ومعيلات';
  }
  if (/ديون|غارم/u.test(rawType)) return 'سداد ديون';
  if (
    c.vulnerability?.housingCondition === 'dilapidated_urgent' ||
    /سكن|ترميم|تسقيف/u.test(rawType)
  ) {
    return 'ترميم سكن';
  }
  if (c.vulnerability?.workCapacity === 'none' || /عجز كلي/u.test(rawType)) {
    return 'عجز كلي';
  }
  if (
    c.vulnerability?.hasChronicIllness ||
    /علاج|مرض|أدوية|طبي|صحي/u.test(rawType)
  ) {
    return 'أمراض مزمنة';
  }
  if (
    /غذائية|إطعام|غذاء/u.test(rawType) ||
    c.vulnerability?.foodInsecurityLevel === 'severe'
  ) {
    return 'مساعدات غذائية';
  }
  if (/كفالة|مالية|معيشة|نقدية/u.test(rawType)) {
    return 'كفالة شهرية';
  }
  if (rawType.trim()) {
    const words = rawType
      .replace(/[()[\]+·/-]/gu, ' ')
      .trim()
      .split(/\s+/u)
      .filter(Boolean);
    if (words.length > 0) return words.slice(0, 2).join(' ');
  }
  return 'كفالة شهرية';
}

export function parseRevisionItems(rawNote?: string): string[] {
  if (!rawNote) return [];
  const cleanedHeader = rawNote
    .replace(/^\[إرجاع لاستكمال النواقص\]:?\s*/u, '')
    .replace(/^ملاحظات الإدارة لاستكمال الملف:?\s*/u, '')
    .trim();

  const rawLines = cleanedHeader
    .split(/\r?\n|(?=\s*•\s*)|(?=\s+-\s+)|(?=\s+س\d+\s*:)/u)
    .map((line) => line.replace(/^[-•*]\s*/u, '').trim())
    .filter(Boolean);

  const filteredLines = rawLines.filter(
    (line) =>
      !/^يرجى استكمال وتعديل نواقص البحث الميداني التالية:?$/u.test(line) &&
      !/^ملاحظات الإدارة لاستكمال الملف:?$/u.test(line)
  );

  return filteredLines.length > 0 ? filteredLines : rawLines;
}
