import type { ChronicDiseaseConfig } from '@/types';

export { INITIAL_CASES } from './mock-cases';
export {
  INITIAL_DONATIONS,
  INITIAL_VISITS,
  INITIAL_RESEARCH_REPORTS,
} from './mock-operations';
export {
  INITIAL_AUDIT_LOGS,
  INITIAL_RESEARCHERS,
  INITIAL_CASE_NOTES,
} from './mock-team-and-logs';

export const DEFAULT_CHRONIC_DISEASES: ChronicDiseaseConfig[] = [
  { id: 'cd-diabetes', name: 'السكري', defaultMonthlyCost: 450, isActive: true },
  { id: 'cd-heart-bp', name: 'ضغط الدم وأمراض القلب', defaultMonthlyCost: 550, isActive: true },
  { id: 'cd-disc-joints', name: 'انزلاق غضروفي وخشونة المفاصل', defaultMonthlyCost: 400, isActive: true },
  { id: 'cd-kidney', name: 'فشل كلوي / غسيل كلى', defaultMonthlyCost: 1200, isActive: true },
  { id: 'cd-oncology', name: 'أورام وعلاج كيميائي', defaultMonthlyCost: 1800, isActive: true },
  { id: 'cd-chest-asthma', name: 'حساسية صدر وربو مزمن', defaultMonthlyCost: 350, isActive: true },
  { id: 'cd-liver', name: 'أمراض الكبد المزمنة', defaultMonthlyCost: 650, isActive: true },
  { id: 'cd-neuro', name: 'إعاقة حركية أو عصبية مزمنة', defaultMonthlyCost: 500, isActive: true },
];
