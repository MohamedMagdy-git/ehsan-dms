import type { ChronicDiseaseConfig, ShariaDonationCategory } from '@/types';

export { INITIAL_CASES } from './mock-cases';
export {
  INITIAL_DONATIONS,
  INITIAL_VISITS,
  INITIAL_RESEARCH_REPORTS,
} from './mock-operations';
export {
  INITIAL_AUDIT_LOGS,
  INITIAL_RESEARCHERS,
  INITIAL_FAST_TRACK_ORDERS,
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

export const DEFAULT_SHARIA_CATEGORIES: ShariaDonationCategory[] = [
  {
    id: 'sharia-01',
    name: 'زكاة مال',
    description: 'مصارف الزكاة الشرعية للفقراء والمساكين والأشد احتياجاً وفق الضوابط الفقهية',
    color: 'emerald',
    iconName: 'Coins',
    isActive: true,
    isSystemDefault: true,
  },
  {
    id: 'sharia-02',
    name: 'كفالة أيتام',
    description: 'إعاشة ورعاية وتعليم الأيتام القُصّر والأسر فاقدة العائل',
    color: 'purple',
    iconName: 'HeartHandshake',
    isActive: true,
    isSystemDefault: true,
  },
  {
    id: 'sharia-03',
    name: 'رعاية صحية ودواء / مرضى',
    description: 'علاج، أدوية الأمراض المزمنة، جلسات غسيل الكلى، والعمليات الجراحية',
    color: 'rose',
    iconName: 'Activity',
    isActive: true,
    isSystemDefault: true,
  },
  {
    id: 'sharia-04',
    name: 'صدقة جارية',
    description: 'مشروعات خيرية وتنموية مستدامة وأوجه الصدقات العامة المطلقة',
    color: 'teal',
    iconName: 'Sparkles',
    isActive: true,
    isSystemDefault: true,
  },
  {
    id: 'sharia-05',
    name: 'سداد ديون / غارمين',
    description: 'تفريج كرب الغارمين والمديونين المتعثرين المهددين بالحبس',
    color: 'amber',
    iconName: 'ShieldAlert',
    isActive: true,
    isSystemDefault: true,
  },
  {
    id: 'sharia-06',
    name: 'إطعام ومساعدات غذائية',
    description: 'كراتين وطرود ومساعدات غذائية دورية وإفطار الأسر المتعففة',
    color: 'cyan',
    iconName: 'ShoppingBag',
    isActive: true,
    isSystemDefault: true,
  },
  {
    id: 'sharia-07',
    name: 'دعم سكن وترميم',
    description: 'تسقيف وترميم المنازل المتهالكة وسداد متأخرات الإيجار لحماية الأسر من الإخلاء',
    color: 'indigo',
    iconName: 'Home',
    isActive: true,
    isSystemDefault: true,
  },
];
