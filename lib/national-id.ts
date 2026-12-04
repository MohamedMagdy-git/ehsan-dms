/**
 * وحدة التحقق واستخراج البيانات من الرقم القومي المصري (14 رقماً)
 * الصيغة القياسية: C YY MM DD GG SSSS V
 * - C: القرن (2 = مواليد 1900..1999، 3 = مواليد 2000..2099)
 * - YYMMDD: تاريخ الميلاد
 * - GG: كود المحافظة
 */

export interface ParsedEgyptianNationalId {
  isValid: boolean;
  nationalId: string;
  birthDate: string; // YYYY-MM-DD
  age: number;
  isMinor: boolean; // age < 18
  birthYear: number;
  birthMonth: number;
  birthDay: number;
  governorateCode: string;
  gender: 'male' | 'female';
  error?: string;
}

const VALID_GOVERNORATE_CODES = new Set([
  '01', // القاهرة
  '02', // الإسكندرية
  '03', // بورسعيد
  '04', // السويس
  '11', // دمياط
  '12', // الدقهلية
  '13', // الشرقية
  '14', // القليوبية
  '15', // كفر الشيخ
  '16', // الغربية
  '17', // المنوفية
  '18', // البحيرة
  '19', // الإسماعيلية
  '21', // الجيزة
  '22', // بني سويف
  '23', // الفيوم
  '24', // المنيا
  '25', // أسيوط
  '26', // سوهاج
  '27', // قنا
  '28', // أسوان
  '29', // الأقصر
  '31', // البحر الأحمر
  '32', // الوادي الجديد
  '33', // مطروح
  '34', // شمال سيناء
  '35', // جنوب سيناء
  '88', // مواليد خارج الجمهورية
]);

/**
 * تطبيع الأرقام العربية الشرقية (٠-٩) إلى الأرقام القياسية (0-9) وإزالة المسافات
 */
export function normalizeNationalIdDigits(raw: string): string {
  return String(raw || '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/\s+/g, '')
    .trim();
}

/**
 * حساب السن بالسنوات وتحديد ما إذا كان الفرد قاصراً (أقل من 18 سنة)
 * يسمح باستخدامه أيضاً عند إدخال أو تعديل تاريخ الميلاد يدوياً للقُصّر بدون رقم قومي
 */
export function calculateAgeFromBirthDate(
  birthDateStr: string,
  referenceDateInput: Date | string = '2026-11-15'
): { age: number; isMinor: boolean } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(birthDateStr || '').trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const birthDate = new Date(Date.UTC(year, month - 1, day));
  if (
    isNaN(birthDate.getTime()) ||
    birthDate.getUTCFullYear() !== year ||
    birthDate.getUTCMonth() !== month - 1 ||
    birthDate.getUTCDate() !== day
  ) {
    return null;
  }

  const refDate =
    typeof referenceDateInput === 'string'
      ? new Date(`${referenceDateInput.split('T')[0]}T00:00:00Z`)
      : referenceDateInput;
  const effectiveRef = isNaN(refDate.getTime())
    ? new Date(Date.UTC(2026, 10, 15))
    : refDate;

  let age = effectiveRef.getUTCFullYear() - year;
  const monthDiff = effectiveRef.getUTCMonth() + 1 - month;
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && effectiveRef.getUTCDate() < day)
  ) {
    age -= 1;
  }

  if (age < 0 || age > 130) {
    return null;
  }

  return {
    age,
    isMinor: age < 18,
  };
}

/**
 * استخراج تاريخ الميلاد (YYYY-MM-DD) والسن (age) وحالة القاصر (isMinor: age < 18) من الرقم القومي المصري
 */
export function parseEgyptianNationalId(
  nid: string,
  referenceDateInput: Date | string = '2026-11-15'
): ParsedEgyptianNationalId {
  const normalized = normalizeNationalIdDigits(nid);

  const invalidResult = (error: string): ParsedEgyptianNationalId => ({
    isValid: false,
    nationalId: normalized,
    birthDate: '',
    age: 0,
    isMinor: false,
    birthYear: 0,
    birthMonth: 0,
    birthDay: 0,
    governorateCode: '',
    gender: 'male',
    error,
  });

  if (!/^\d{14}$/.test(normalized)) {
    return invalidResult('الرقم القومي يجب أن يتكون من 14 رقماً بالضبط.');
  }

  const centuryDigit = normalized.charAt(0);
  if (centuryDigit !== '2' && centuryDigit !== '3') {
    return invalidResult('الرقم القومي يجب أن يبدأ بالرقم 2 أو 3.');
  }

  const centuryBase = centuryDigit === '2' ? 1900 : 2000;
  const yy = Number(normalized.slice(1, 3));
  const mm = Number(normalized.slice(3, 5));
  const dd = Number(normalized.slice(5, 7));
  const govCode = normalized.slice(7, 9);
  const genderDigit = Number(normalized.charAt(12));

  const fullYear = centuryBase + yy;

  if (mm < 1 || mm > 12) {
    return invalidResult('شهر الميلاد في الرقم القومي غير صحيح.');
  }

  if (dd < 1 || dd > 31) {
    return invalidResult('يوم الميلاد في الرقم القومي غير صحيح.');
  }

  const birthDateStr = `${fullYear}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
  const ageInfo = calculateAgeFromBirthDate(birthDateStr, referenceDateInput);

  if (!ageInfo) {
    return invalidResult('تاريخ الميلاد المستخرج من الرقم القومي غير صحيح.');
  }

  if (!VALID_GOVERNORATE_CODES.has(govCode)) {
    return invalidResult('كود المحافظة في الرقم القومي غير معتمد.');
  }

  return {
    isValid: true,
    nationalId: normalized,
    birthDate: birthDateStr,
    age: ageInfo.age,
    isMinor: ageInfo.isMinor,
    birthYear: fullYear,
    birthMonth: mm,
    birthDay: dd,
    governorateCode: govCode,
    gender: genderDigit % 2 === 1 ? 'male' : 'female',
  };
}

/**
 * التحقق من صحة الرقم القومي المصري (14 رقماً، يبدأ بـ 2 أو 3، وتاريخ ميلاد وكود محافظة صحيحان)
 */
export function validateEgyptianNationalId(
  nid: string,
  referenceDateInput: Date | string = '2026-11-15'
): boolean {
  return parseEgyptianNationalId(nid, referenceDateInput).isValid;
}
