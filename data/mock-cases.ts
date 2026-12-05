import type { BeneficiaryCase } from '@/types';
import { MOCK_CASES_PENDING_1 } from './mock-cases-pending-1';
import { MOCK_CASES_PENDING_2 } from './mock-cases-pending-2';
import { MOCK_CASES_CORE_A } from './mock-cases-core-a';
import { MOCK_CASES_CORE_B } from './mock-cases-core-b';
import { MOCK_CASES_CORE_C } from './mock-cases-core-c';

/**
 * بيانات الحالات التجريبية (Mock Data) معزولة عن الحالة الأولية الصفرية للاستمارة الجديدة.
 * تُستخدم فقط للعرض الديمو أو فحص/تعديل الحالات المسجلة مسبقاً.
 */
export const INITIAL_CASES: BeneficiaryCase[] = [
  ...MOCK_CASES_PENDING_1,
  ...MOCK_CASES_PENDING_2,
  ...MOCK_CASES_CORE_A,
  ...MOCK_CASES_CORE_B,
  ...MOCK_CASES_CORE_C,
];
