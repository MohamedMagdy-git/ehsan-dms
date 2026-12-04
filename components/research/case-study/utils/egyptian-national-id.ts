import { IdentityAttachments, MemberMedicalBlock } from '@/types';

export interface ParsedEgyptianNationalId {
  isValid: boolean;
  birthDate?: string; // YYYY-MM-DD
  age?: number;
  errorMessage?: string;
}

/**
 * التحقق من الرقم القومي المصري (14 رقم يبدأ بـ 2 أو 3)
 * واستخراج تاريخ الميلاد والسن تلقائياً
 */
export function parseEgyptianNationalId(raw: string): ParsedEgyptianNationalId {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) {
    return { isValid: false };
  }
  if (digits.length !== 14) {
    return {
      isValid: false,
      errorMessage: 'الرقم القومي يجب أن يتكون من 14 رقماً',
    };
  }

  const centuryDigit = digits[0];
  if (centuryDigit !== '2' && centuryDigit !== '3') {
    return {
      isValid: false,
      errorMessage: 'الرقم القومي يجب أن يبدأ بالرقم 2 أو 3',
    };
  }

  const century = centuryDigit === '2' ? 1900 : 2000;
  const yy = parseInt(digits.slice(1, 3), 10);
  const mm = parseInt(digits.slice(3, 5), 10);
  const dd = parseInt(digits.slice(5, 7), 10);

  if (Number.isNaN(yy) || Number.isNaN(mm) || Number.isNaN(dd) || mm < 1 || mm > 12 || dd < 1 || dd > 31) {
    return {
      isValid: false,
      errorMessage: 'تاريخ الميلاد المضمّن في الرقم القومي غير صحيح',
    };
  }

  const fullYear = century + yy;
  const birthDateObj = new Date(fullYear, mm - 1, dd);
  if (
    birthDateObj.getFullYear() !== fullYear ||
    birthDateObj.getMonth() !== mm - 1 ||
    birthDateObj.getDate() !== dd
  ) {
    return {
      isValid: false,
      errorMessage: 'تاريخ الميلاد في الرقم القومي غير صالح',
    };
  }

  const today = new Date();
  let age = today.getFullYear() - fullYear;
  const monthDiff = today.getMonth() - (mm - 1);
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dd)) {
    age--;
  }

  if (age < 0 || age > 115) {
    return {
      isValid: false,
      errorMessage: 'تاريخ الميلاد المستخرج خارج النطاق المنطقي',
    };
  }

  const birthDate = `${fullYear}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
  return {
    isValid: true,
    birthDate,
    age,
  };
}

export function calculateAgeFromBirthDate(birthDate: string): number | null {
  if (!birthDate) return null;
  const parts = birthDate.split('-');
  if (parts.length !== 3) return null;
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  const day = parseInt(parts[2], 10);
  if (Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(day)) return null;

  const today = new Date();
  let age = today.getFullYear() - year;
  const mDiff = today.getMonth() - (month - 1);
  if (mDiff < 0 || (mDiff === 0 && today.getDate() < day)) {
    age--;
  }
  return age >= 0 && age <= 120 ? age : null;
}

export function createEmptyMedicalBlock(): MemberMedicalBlock {
  return {
    hasIllness: false,
    diseases: [],
    conditionDescription: '',
    monthlyTreatmentCost: 0,
    healthCoverage: 'غير مؤمن عليه',
    latestReportDate: '',
    attachments: {},
  };
}

export function createEmptyIdentityDocs(): IdentityAttachments {
  return {};
}
