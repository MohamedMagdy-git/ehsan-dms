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
      'أكمل تسجيل الاستمارة بشكل طبيعي دون قلق؛ تُحفظ إجاباتك تلقائياً على جهازك كمسودة أولاً بأول. ولو أرسلت الاستمارة أثناء انقطاع الشبكة، تُحفظ في قائمة الانتظار وتُرسل تلقائياً للإدارة فور عودة الاتصال.',
  },
  {
    id: 'skip-missing',
    question: 'كيف أتخطى بنداً غير جاهز وأتابع النواقص؟',
    answer:
      'أثناء ملء الاستمارة يمكنك الضغط على «تخطي» لأي بند أو مستند غير متوفر وقت الزيارة والانتقال للسؤال التالي. لاحقاً افتح ملف الحالة واضغط على «متابعة الاستمارة» لتظهر لك البنود المتخطّاة والناقصة وتعود لأي خطوة منها بضغطة واحدة.',
  },
  {
    id: 'admin-notes',
    question: 'كيف أتابع ملاحظات الإدارة وأرد عليها؟',
    answer:
      'أي ملاحظة يرسلها المدير لك بوضع فريق العمل تظهر فوراً في جرس الإشعارات بأعلى الشاشة الرئيسية. اضغط على الإشعار ليفتح ملف الحالة مباشرةً على تبويب «الملاحظات»، ويمكنك كتابة ردك هناك ليصل إلى الإدارة فوراً.',
  },
  {
    id: 'edit-after-submit',
    question: 'هل يمكنني تعديل الاستمارة بعد إرسالها للمراجعة؟',
    answer:
      'بعد إرسال الاستمارة تصبح بانتظار المراجعة لدى الإدارة لفحصها واعتمادها. إذا احتاجت الحالة تعديلاً أو استكمال مستند، تعيدها الإدارة بحالة «تحتاج تعديل» أو «تحتاج استكمال» وتصلك في التنبيهات لتفتحها وتحدّث البيانات وتعيد إرسالها.',
  },
  {
    id: 'custody-delivery',
    question: 'كيف أثبت تسليم المساعدة للأسرة في كشف العهدة؟',
    answer:
      'تأكد أولاً من مطابقة هوية رب الأسرة أو المستلم المعتمد، ثم سلّم المبلغ المخصص في كشف الصرف وسجّل تأكيد التسليم وتاريخه في سجل العهدة بالتنسيق مع الإدارة لإغلاق الدفعة بدقة.',
  },
  {
    id: 'family-absent',
    question: 'ماذا أفعل لو لم أجد الأسرة أو تغيّر عنوان السكن؟',
    answer:
      'افتح ملف الحالة واكتب ملاحظة واضحة في تبويب «الملاحظات» لإبلاغ الإدارة بتعذر الوصول أو بالعنوان الجديد، وعند الوصول للمنزل الجديد حدّث العنوان وموقع البيت (GPS) داخل الاستمارة قبل إرسالها للمراجعة.',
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
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex items-start gap-3">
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
      <div className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-200/80 overflow-hidden">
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
