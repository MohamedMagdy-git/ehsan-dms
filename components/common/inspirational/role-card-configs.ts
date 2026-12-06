import { Scale, ShieldCheck, Heart, Sparkles } from 'lucide-react';
import type { AppUserRole } from '@/types';
import {
  getDailyQuoteIndex,
  type InspirationalCardData,
  type RoleCardConfig,
} from './role-card-types';

export const ROLE_CARD_CONFIGS: Record<AppUserRole, RoleCardConfig> = {
  admin: {
    roleBadge: 'تذكرة الإدارة والقيادة',
    artCaption: 'العدل والإحسان المؤسسي',
    accentColor: 'var(--brand-primary)',
    badgeStyle: 'bg-slate-100 text-slate-600 border-slate-200/80',
    borderColor: 'border-slate-200/80',
    imageSrc:
      'https://res.cloudinary.com/dlakn3n2r/image/upload/v1791915895/Gemini_Generated_Image_wj70ilwj70ilwj7067.webp',
    Icon: Scale,
    quotes: [
      {
        verse: 'إِنَّ اللَّهَ يَأْمُرُ بِالْعَدْلِ وَالْإِحْسَانِ وَإِيتَاءِ ذِي الْقُرْبَىٰ',
        reference: 'سورة النحل · الآية 90',
        themeLabel: 'العدل والإحسان المؤسسي',
        reflectionTitle: 'من هدي الآية في منظومة إحسان',
        reflectionText:
          'إدارة أمانة المساعدات تقوم على العدل والإنصاف في دراسة استحقاق الأسر، والتجرد في التقييم، وإيصال الحقوق لذوي الحاجة بإحسان يحفظ كرامتهم دون محاباة أو تفريط.',
      },
      {
        verse:
          'يَا أَيُّهَا الَّذِينَ آمَنُوا كُونُوا قَوَّامِينَ بِالْقِسْطِ شُهَدَاءَ لِلَّهِ وَلَوْ عَلَىٰ أَنفُسِكُمْ',
        reference: 'سورة النساء · الآية 135',
        themeLabel: 'الاستقامة والشهادة بالحق',
        reflectionTitle: 'من هدي الآية في حوكمة القرارات',
        reflectionText:
          'القيادة الرشيدة في العمل الخيري ترتكز على تجرد القرار الإداري وإعلاء معايير الاستحقاق الموضوعية فوق كل اعتبار شخصي صيانةً لحقوق الضعفاء.',
      },
      {
        verse:
          'وَشَاوِرْهُمْ فِي الْأَمْرِ ۖ فَإِذَا عَزَمْتَ فَتَوَكَّلْ عَلَى اللَّهِ ۚ إِنَّ اللَّهَ يُحِبُّ الْمُتَوَكِّلِينَ',
        reference: 'سورة آل عمران · الآية 159',
        themeLabel: 'الشورى وتكامل الرأي',
        reflectionTitle: 'من هدي الآية في إدارة المبادرة',
        reflectionText:
          'اتخاذ قرارات الدعم والتخصيص ينبني على مشورة فريق الباحثين والمحاسبين وتكامل الخبرات، لضمان سداد الرأي وبركة العمل الجماعي.',
      },
      {
        verse: 'إِنَّ خَيْرَ مَنِ اسْتَأْجَرْتَ الْقَوِيُّ الْأَمِينُ',
        reference: 'سورة القصص · الآية 26',
        themeLabel: 'الكفاءة والأمانة القيادية',
        reflectionTitle: 'من هدي الآية في معايير الإدارة',
        reflectionText:
          'إسناد مهام رعاية الأسر للأكفأ والأخلص يضمن وصول الدعم لمستحقيه بدقة، ويعزز بناء منظومة إنسانية متماسكة تستحق ثقة المجتمع.',
      },
    ],
  },
  finance: {
    roleBadge: 'تذكرة الأمانة المالية',
    artCaption: 'صيانة الأمانة والشفافية',
    accentColor: '#004e7c',
    badgeStyle: 'bg-slate-100 text-slate-600 border-slate-200/80',
    borderColor: 'border-slate-200/80',
    imageSrc:
      'https://res.cloudinary.com/dlakn3n2r/image/upload/t_for_you/v1791915149/Gemini_Generated_Image_u7pzswu7pzswu7pz.webp',
    Icon: ShieldCheck,
    quotes: [
      {
        verse:
          'إِنَّ اللَّهَ يَأْمُرُكُمْ أَن تُؤَدُّوا الْأَمَانَاتِ إِلَىٰ أَهْلِهَا وَإِذَا حَكَمْتُم بَيْنَ النَّاسِ أَن تَحْكُمُوا بِالْعَدْلِ',
        reference: 'سورة النساء · الآية 58',
        themeLabel: 'الأمانة والنزاهة المالية',
        reflectionTitle: 'من هدي الآية في إدارة الخزينة',
        reflectionText:
          'صيانة أموال الصدقات والتبرعات بأمانة تامة وشفافية مطلقة، والوفاء الدقيق بشروط أهل الخير في الأرصدة المقيدة، وفصلها عن الصندوق العام التزاماً بالعهد وسلامة للمقصد.',
      },
      {
        verse: 'وَأَوْفُوا الْكَيْلَ وَالْمِيزَانَ بِالْقِسْطِ ۖ لَا نُكَلِّفُ نَفْسًا إِلَّا وُسْعَهَا',
        reference: 'سورة الأنعام · الآية 152',
        themeLabel: 'دقة الحسابات وإبراء الذمة',
        reflectionTitle: 'من هدي الآية في تدقيق الميزانيات',
        reflectionText:
          'التدقيق المالي الرصين وإحكام القيود المحاسبية يضمن عدم هدر أي جنيه من أموال المتبرعين ويوجه كل مساهمة إلى وجهتها الشرعية المحددة.',
      },
      {
        verse: 'يَا أَيُّهَا الَّذِينَ آمَنُوا أَوْفُوا بِالْعُقُودِ',
        reference: 'سورة المائدة · الآية 1',
        themeLabel: 'الوفاء بشروط التبرع المشروط',
        reflectionTitle: 'من هدي الآية في إدارة الصناديق المقيدة',
        reflectionText:
          'شرط الواقف والمتبرع كحكم الشارع؛ فالالتزام بتوجيه أموال كفالة الأيتام والرعاية الطبية لما خُصصت له هو أصل الوفاء بالعهد وبركة الخزينة.',
      },
      {
        verse: 'وَالَّذِينَ هُمْ لِأَمَانَاتِهِمْ وَعَهْدِهِمْ رَاعُونَ',
        reference: 'سورة المؤمنون · الآية 8',
        themeLabel: 'رعاية الأمانة وحفظ الحقوق',
        reflectionTitle: 'من هدي الآية في أمانة الصندوق',
        reflectionText:
          'المسؤول المالي حارس لأموال المحسنين وحقوق المساكين، ويقظته في التوثيق والمطابقة هي صمام الأمان المالي لمنظومة إحسان.',
      },
    ],
  },
  researcher: {
    roleBadge: 'تذكرة الباحث الميداني',
    artCaption: 'حفظ الكرامة والزيارة الميدانية',
    accentColor: '#047857',
    badgeStyle: 'bg-slate-100 text-slate-600 border-slate-200/80',
    borderColor: 'border-slate-200/80',
    imageSrc:
      'https://res.cloudinary.com/dlakn3n2r/image/upload/t_for_you/v1791915140/Gemini_Generated_Image_glickaglickaglic.webp',
    Icon: Heart,
    quotes: [
      {
        verse: 'قَوْلٌ مَّعْرُوفٌ وَمَغْفِرَةٌ خَيْرٌ مِّن صَدَقَةٍ يَتْبَعُهَا أَذًى ۗ وَاللَّهُ غَنِيٌّ حَلِيمٌ',
        reference: 'سورة البقرة · الآية 263',
        themeLabel: 'الرحمة وصون الكرامة والستر',
        reflectionTitle: 'من هدي الآية في الزيارات الميدانية',
        reflectionText:
          'عزة نفس الأسر المتعففة وستر أحوالهم أمانة مقدسة؛ فالكلمة الطيبة وحسن الاستماع وبشاشة الوجه أثناء الاستقصاء تسبق العطاء المادي وتبقي أثره مباركاً وطيباً.',
      },
      {
        verse:
          'يَحْسَبُهُمُ الْجَاهِلُ أَغْنِيَاءَ مِنَ التَّعَفُّفِ تَعْرِفُهُم بِسِيمَاهُمْ لَا يَسْأَلُونَ النَّاسَ إِلْحَافًا',
        reference: 'سورة البقرة · الآية 273',
        themeLabel: 'فطنة التقصي ورصد المتعففين',
        reflectionTitle: 'من هدي الآية في رصد الاحتياج الخفي',
        reflectionText:
          'رسالة الباحث الميداني هي النفاذ إلى الأسر المتعففة التي يمنعها الحياء من السؤال، واكتشاف فجوة الدخل الحقيقية بحكمة وحس إنساني رفيع.',
      },
      {
        verse:
          'يَا أَيُّهَا الَّذِينَ آمَنُوا إِن جَاءَكُمْ فَاسِقٌ بِنَبَإٍ فَتَبَيَّنُوا أَن تُصِيبُوا قَوْمًا بِجَهَالَةٍ',
        reference: 'سورة الحجرات · الآية 6',
        themeLabel: 'التثبت والموضوعية الميدانية',
        reflectionTitle: 'من هدي الآية في توثيق الحالات',
        reflectionText:
          'المعاينة الميدانية الواقعية وفحص المستندات بتجرد يحمي حقوق الأسر الأشد احتياجاً ويمنع حرمان المستحقين بسبب معلومات مغلوطة أو انطباعات عابرة.',
      },
      {
        verse:
          'فَبِمَا رَحْمَةٍ مِّنَ اللَّهِ لِنتَ لَهُمْ ۖ وَلَوْ كُنتَ فَظًّا غَلِيظَ الْقَلْبِ لَانفَضُّوا مِنْ حَوْلِكَ',
        reference: 'سورة آل عمران · الآية 159',
        themeLabel: 'اللين وجبر الخواطر',
        reflectionTitle: 'من هدي الآية في التعامل الإنساني',
        reflectionText:
          'دخول بيوت المحتاجين عبادة تتطلب لين الجانب وجبر الخواطر، ليكون الباحث سفيراً للرحمة ومصدر طمأنينة للأسر في أشد أوقات ضعفهم.',
      },
    ],
  },
  donor: {
    roleBadge: 'تذكرة المتبرع والمساهم الكريم',
    artCaption: 'بذرة الخير ونماء الأثر',
    accentColor: '#b45309',
    badgeStyle: 'bg-slate-100 text-slate-600 border-slate-200/80',
    borderColor: 'border-slate-200/80',
    imageSrc:
      'https://res.cloudinary.com/dlakn3n2r/image/upload/t_for_you/v1791915137/Gemini_Generated_Image_xfg3txfg3txfg3tx.webp',
    Icon: Sparkles,
    quotes: [
      {
        verse:
          'مَّثَلُ الَّذِينَ يُنفِقُونَ أَمْوَالَهُمْ فِي سَبِيلِ اللَّهِ كَمَثَلِ حَبَّةٍ أَنبَتَتْ سَبْعَ سَنَابِلَ فِي كُلِّ سُنبُلَةٍ مِّائَةُ حَبَّةٍ ۗ وَاللَّهُ يُضَاعِفُ لِمَن يَشَاءُ',
        reference: 'سورة البقرة · الآية 261',
        themeLabel: 'الصدقة والبركة ونماء الأثر',
        reflectionTitle: 'من هدي الآية في بوابة العطاء',
        reflectionText:
          'كل مساهمة تجود بها هي بذرة خير ونماء يضاعف الله أثرها وبركتها؛ تفرج كربة أسرة متعففة وتثمر سداً حقيقياً لفجوات الاحتياج الإنساني في المجتمع.',
      },
      {
        verse: 'وَمَا أَنفَقْتُم مِّن شَيْءٍ فَهُوَ يُخْلِفُهُ ۖ وَهُوَ خَيْرُ الرَّازِقِينَ',
        reference: 'سورة سبأ · الآية 39',
        themeLabel: 'اليقين في الإخلاف والبركة',
        reflectionTitle: 'من هدي الآية في طمأنينة الباذل',
        reflectionText:
          'عطاء الخير لا ينقص مالاً بل يزكيه ويفتح أبواب التوفيق والبركة في الرزق، فما يُبذل في سد حاجة مريض أو يتيم محفوظ ومخلوف بوعد الله الحق.',
      },
      {
        verse:
          'الَّذِينَ يُنفِقُونَ أَمْوَالَهُم بِاللَّيْلِ وَالنَّهَارِ سِرًّا وَعَلَانِيَةً فَلَهُمْ أَجْرُهُمْ عِندَ رَبِّهِمْ وَلَا خَوْفٌ عَلَيْهِمْ وَلَا هُمْ يَحْزَنُونَ',
        reference: 'سورة البقرة · الآية 274',
        themeLabel: 'السكينة والأمان الإلهي',
        reflectionTitle: 'من هدي الآية في أثر الإنفاق',
        reflectionText:
          'استدامة البذل في السر والعلن تورث القلب سكينة وأماناً وتدفع المكاره، وتجعل أثرك الإنساني شاهداً حياً يمتد في حياة الأسر المستفيدة.',
      },
      {
        verse:
          'إِنَّ الَّذِينَ يَتْلُونَ كِتَابَ اللَّهِ وَأَقَامُوا الصَّلَاةَ وَأَنفَقُوا مِمَّا رَزَقْنَاهُمْ سِرًّا وَعَلَانِيَةً يَرْجُونَ تِجَارَةً لَّن تَبُورَ',
        reference: 'سورة فاطر · الآية 29',
        themeLabel: 'التجارة الرابحة مع الله',
        reflectionTitle: 'من هدي الآية في نماء الصدقات',
        reflectionText:
          'مشاركتك في كفالة الحالات ودعم برامج إحسان هي تجارة رابحة موثقة بالأثر، تثمر فرجاً عاجلاً للمستحقين وأجراً باقياً لا ينقطع.',
      },
    ],
  },
};

export function getDailyInspirationalCard(role: AppUserRole): InspirationalCardData {
  const config = ROLE_CARD_CONFIGS[role] || ROLE_CARD_CONFIGS.admin;
  const quoteIndex = getDailyQuoteIndex(config.quotes.length);
  const activeQuote = config.quotes[quoteIndex] || config.quotes[0];

  return {
    verse: activeQuote.verse,
    reference: activeQuote.reference,
    themeLabel: activeQuote.themeLabel,
    reflectionTitle: activeQuote.reflectionTitle,
    reflectionText: activeQuote.reflectionText,
    roleBadge: config.roleBadge,
    artCaption: config.artCaption,
    accentColor: config.accentColor,
    badgeStyle: config.badgeStyle,
    borderColor: config.borderColor,
    imageSrc: config.imageSrc,
    Icon: config.Icon,
  };
}

export const INSPIRATIONAL_CARDS: Record<AppUserRole, InspirationalCardData> = {
  admin: getDailyInspirationalCard('admin'),
  finance: getDailyInspirationalCard('finance'),
  researcher: getDailyInspirationalCard('researcher'),
  donor: getDailyInspirationalCard('donor'),
};
