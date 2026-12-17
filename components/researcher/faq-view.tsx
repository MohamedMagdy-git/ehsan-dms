'use client';

import React, { useState } from 'react';
import { ArrowRight, ChevronDown, HelpCircle } from 'lucide-react';

interface FaqViewProps {
  onBack: () => void;
}

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const RESEARCHER_FAQ_ITEMS: ReadonlyArray<FaqItem> = [
  {
    id: 'offline',
    question: 'ماذا أفعل لو انقطع الإنترنت أثناء الزيارة؟',
    answer:
      'أكمل تسجيل الاستمارة بشكل طبيعي؛ تُحفظ إجاباتك تلقائياً كمسودة على جهازك أولاً بأول. وإذا أنهيت الاستمارة بالكامل أثناء انقطاع الشبكة وضغطت «إرسال الدراسة للمراجعة»، تُحفظ على جهازك بحالة «بانتظار المزامنة» وتُرسل تلقائياً فور عودة الإنترنت (وينطبق نفس الشيء على تأكيدات «التسليم»).',
  },
  {
    id: 'skip-missing',
    question: 'كيف أتخطى بنداً غير جاهز الآن وأعود للنواقص لاحقاً؟',
    answer:
      'أثناء ملء الاستمارة اضغط على «تخطي مؤقتاً» أعلى السؤال للانتقال لما بعده، ثم احفظ الملف بزر «حفظ كمسودة» عند الوصول لخطوة المراجعة. لاحقاً افتح ملف الحالة واضغط على «متابعة الاستمارة» في الشريط السفلي (أو على دائرة «اكتمال الملف» بالأعلى) واختر «الناقص فقط» لتصل لأي بند ناقص بضغطة واحدة.',
  },
  {
    id: 'submit-docs-completion',
    question: 'لماذا زر «إرسال الدراسة للمراجعة» غير مفعّل؟ وما الأوراق المطلوبة؟',
    answer:
      'يُفتح زر الإرسال تلقائياً عند وصول «اكتمال الملف» إلى 100% (بما فيها الأوراق المطلوبة مثل البطاقة أو شهادات الميلاد أو التقارير الطبية عند وجود مرض). يمكنك رفع صور واضحة من الكاميرا أو ملفات PDF بالضغط على «رفع» وتُحفظ تلقائياً حتى بدون إنترنت، وإذا نقصك مستند اضغط «حفظ كمسودة» لحين استكماله.',
  },
  {
    id: 'voice-and-gps',
    question: 'كيف أستخدم التسجيل الصوتي وتحديد موقع البيت (GPS) بدقة؟',
    answer:
      'في حقول الكتابة المفتوحة اضغط على «تحدث بدلاً من الكتابة» للتحدث بالصوت بدلاً من الكتابة اليدوية (يحتاج لاتصال بالإنترنت وإذن الميكروفون). وفي خطوة «العنوان التفصيلي والموقع»، قف أمام منزل الأسرة أو في مكان مفتوح واضغط «تحديد موقع البيت (GPS)» مع السماح للتطبيق بالوصول للموقع.',
  },
  {
    id: 'family-absent',
    question: 'ماذا أفعل لو لم أجد الأسرة أو تغيّر عنوان السكن؟',
    answer:
      'يمكنك الاتصال بالأسرة أولاً عبر أزرار «اتصال» أو «واتساب» أعلى ملف الحالة. إذا تعذر الوصول، اكتب السبب في تبويب «الملاحظات» ليعرف فريق المراجعة، واترك الملف كـ«مسودة» دون إرسال. وعند الوصول للعنوان الجديد، حدّث العنوان واضغط «تحديث موقع البيت (GPS)» داخل الاستمارة.',
  },
  {
    id: 'admin-notes',
    question: 'كيف أتابع إشعارات وملاحظات الإدارة وأرد عليها؟',
    answer:
      'أي ملاحظة أو تكليف من الإدارة يظهر في جرس «الإشعارات» أعلى الشاشة الرئيسية. عند الضغط على إشعار الملاحظة يُفتح ملف الحالة مباشرة على تبويب «الملاحظات» لتكتب ردك وتضغط «إرسال الملاحظة»، بينما تفتح إشعارات التكليف أو استكمال البيانات على تبويب «نظرة عامة» لعرض تفاصيل المطلوب.',
  },
  {
    id: 'edit-after-submit',
    question: 'هل يمكنني تعديل الاستمارة بعد إرسالها للمراجعة؟',
    answer:
      'بعد الإرسال تصبح الحالة «قيد المراجعة» لدى الإدارة، ويمكنك فتحها والضغط على «تعديل بيانات الحالة» عند الحاجة. وإذا احتاجت الإدارة تعديلاً أو بيانات إضافية ستعيدها لك بحالة «استكمال البيانات» وتظهر لك في «الإشعارات» مع البنود الناقصة لتحدّثها وتعيد الإرسال.',
  },
  {
    id: 'periodic-update-180',
    question: 'ما معنى حالة «تحديث البيانات» التي تظهر لبعض الأسر؟',
    answer:
      'هي حالات معتمدة مرّ على آخر زيارة ميدانية لها 180 يوماً (6 أشهر) وتحتاج زيارة متابعة للتأكد من وضع الأسرة الحالي (الدخل، الأفراد، الحالة الصحية، والمستندات). ستجدها مجمّعة أيضاً في «المزيد ← الزيارات الميدانية» تحت فلتر «تحتاج زيارة»؛ افتح الحالة واضغط «تعديل بيانات الحالة» ثم أعد إرسالها.',
  },
  {
    id: 'custody-delivery',
    question: 'كيف أثبت تسليم المساعدة للأسرة في تبويب «التسليم»؟',
    answer:
      'افتح تبويب «التسليم» من الشريط السفلي، وتأكد من هوية المستلم وطريقة الصرف الموضحة بالبطاقة («تسليم نقدي» أو «محفظة إلكترونية»). من قائمة «بانتظار التسليم» اضغط «تأكيد التسليم» واختر «تاريخ التسليم» ثم أكّد. ولو احتجت تصحيح التاريخ لاحقاً، افتح تبويب «تم التسليم» واضغط «تعديل» (كما يمكنك من هناك اختيار «تراجع عن التأكيد»).',
  },
  {
    id: 'forgot-password',
    question: 'ماذا أفعل لو نسيت كلمة المرور؟',
    answer:
      'تواصل مع إدارة الجمعية لإصدار كلمة مرور جديدة لحسابك، وستظل فعّالة معك لتسجيل الدخول من أي هاتف حتى تطلب تغييرها.',
  },
];

export function FaqView({ onBack }: FaqViewProps) {
  const [openId, setOpenId] = useState<string | null>(RESEARCHER_FAQ_ITEMS[0].id);

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      dir="rtl"
      aria-label="الأسئلة الشائعة"
      className="flex-1 bg-[#F8FAFC] px-4 pt-4 pb-6 space-y-4"
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onBack}
          aria-label="الرجوع إلى المزيد"
          className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
        >
          <ArrowRight size={17} />
        </button>
        <h1 className="text-slate-900 font-bold text-xl tracking-tight">الأسئلة الشائعة</h1>
      </div>

      {/* Quiet Intro Card */}
      <div className="rounded-2xl bg-white border border-slate-200/70 p-4 flex items-start gap-3">
        <span className="w-9 h-9 rounded-xl bg-[#005756]/10 text-[#005756] flex items-center justify-center shrink-0">
          <HelpCircle size={18} aria-hidden="true" />
        </span>
        <div className="space-y-0.5 min-w-0">
          <h2 className="text-sm font-bold text-slate-900">إجابات سريعة للعمل الميداني</h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            أهم الإرشادات العملية أثناء الزيارات ومتابعة الحالات مع الإدارة.
          </p>
        </div>
      </div>

      {/* Calm UI Accordion */}
      <div className="rounded-2xl bg-white border border-slate-200/70 divide-y divide-slate-200/80 overflow-hidden">
        {RESEARCHER_FAQ_ITEMS.map((item) => {
          const isOpen = openId === item.id;
          const panelId = `faq-panel-${item.id}`;
          const buttonId = `faq-btn-${item.id}`;

          return (
            <div key={item.id}>
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggleItem(item.id)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-right hover:bg-slate-50/80 transition-colors duration-200 motion-reduce:transition-none cursor-pointer"
              >
                <span
                  className={`text-xs sm:text-sm font-semibold leading-snug transition-colors duration-200 motion-reduce:transition-none ${
                    isOpen ? 'text-[#005756]' : 'text-slate-800'
                  }`}
                >
                  {item.question}
                </span>
                <ChevronDown
                  size={16}
                  aria-hidden="true"
                  className={`shrink-0 transition-transform duration-200 ease-out motion-reduce:transition-none ${
                    isOpen ? 'rotate-180 text-[#005756]' : 'text-slate-400'
                  }`}
                />
              </button>

              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                aria-hidden={!isOpen}
                className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
                  isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                }`}
              >
                <div className="overflow-hidden">
                  <div className="px-4 pb-4 pt-2 text-xs text-slate-600 leading-relaxed bg-slate-50/50 border-t border-slate-100">
                    {item.answer}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
