import type { SurveyChildEntry, SurveyRelativeEntry } from '@/types';
import { formatMedicalSummaryItems } from '@/lib/survey-completeness/qa-sections-1-to-2';
import {
  createEmptyIdentityDocs,
  createEmptyMedicalBlock,
} from '../utils/egyptian-national-id';

export function createNewChildEntry(index: number): SurveyChildEntry {
  return {
    id: `child-${Date.now()}-${index}`,
    name: '',
    nationalId: '',
    birthDate: '',
    age: null,
    gender: '',
    educationStatus: '',
    workStatus: '',
    medical: createEmptyMedicalBlock(false),
    identityDocs: createEmptyIdentityDocs(),
  };
}

export function createNewRelativeEntry(index: number): SurveyRelativeEntry {
  return {
    id: `rel-${Date.now()}-${index}`,
    fullNameQuad: '',
    relationToBreadwinner: '',
    nationalId: '',
    birthDate: '',
    age: null,
    gender: '',
    maritalStatus: '',
    educationLevel: '',
    workAbility: '',
    medical: createEmptyMedicalBlock(false),
    identityDocs: createEmptyIdentityDocs(),
  };
}

export function getChildCompleteness(child: SurveyChildEntry): {
  isComplete: boolean;
  missingHint?: string;
} {
  if (!child.name.trim()) return { isComplete: false, missingHint: 'ناقص: الاسم' };
  if (typeof child.age !== 'number') return { isComplete: false, missingHint: 'ناقص: السن' };
  const medCheck = formatMedicalSummaryItems(child.name || 'ابن', child.medical);
  if (!medCheck.isComplete) return { isComplete: false, missingHint: 'نقص بيانات المرض' };
  const isMinor = child.age < 18;
  const hasIdDoc = isMinor
    ? Boolean(child.identityDocs.birthCertificate)
    : Boolean(child.identityDocs.nationalIdFront && child.identityDocs.nationalIdBack);
  if (!hasIdDoc) {
    return {
      isComplete: false,
      missingHint: isMinor ? 'ناقصة: شهادة الميلاد' : 'ناقصة: صورة البطاقة',
    };
  }
  return { isComplete: true };
}

export function getRelativeCompleteness(rel: SurveyRelativeEntry): {
  isComplete: boolean;
  missingHint?: string;
} {
  if (!rel.fullNameQuad.trim()) return { isComplete: false, missingHint: 'ناقص: الاسم' };
  if (typeof rel.age !== 'number') return { isComplete: false, missingHint: 'ناقص: السن' };
  const medCheck = formatMedicalSummaryItems(rel.fullNameQuad || 'فرد مقيم', rel.medical);
  if (!medCheck.isComplete) return { isComplete: false, missingHint: 'نقص بيانات المرض' };
  const isMinor = rel.age < 18;
  const hasIdDoc = isMinor
    ? Boolean(rel.identityDocs.birthCertificate)
    : Boolean(rel.identityDocs.nationalIdFront && rel.identityDocs.nationalIdBack);
  if (!hasIdDoc) {
    return {
      isComplete: false,
      missingHint: isMinor ? 'ناقصة: شهادة الميلاد' : 'ناقصة: صورة البطاقة',
    };
  }
  return { isComplete: true };
}

export function parseMemberJumpIndex(
  fieldId: string | undefined,
  kind: 'child' | 'resident'
): number | null {
  if (!fieldId) return null;
  const pattern =
    kind === 'child'
      ? /^field-(?:child_|s3-child-)(\d+)/
      : /^field-(?:relative_|s4-resident-)(\d+)/;
  const match = fieldId.match(pattern);
  if (!match) return null;
  const idx = Number(match[1]) - 1;
  return Number.isFinite(idx) && idx >= 0 ? idx : null;
}
