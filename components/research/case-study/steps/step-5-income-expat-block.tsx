'use client';

import React, { useMemo } from 'react';
import type {
  SurveySection2Breadwinner,
  SurveySection3Children,
  SurveySection4Relatives,
  SurveySection5HousingFinancials,
} from '@/types';
import { Step5IncomeSourcesCards } from './step-5-income-sources-cards';
import { VoiceDictationField } from './voice-dictation-field';

interface Step5IncomeExpatBlockProps {
  section5: SurveySection5HousingFinancials;
  onChange: (next: SurveySection5HousingFinancials) => void;
  section2: SurveySection2Breadwinner;
  section3: SurveySection3Children;
  section4: SurveySection4Relatives;
}

const SOFT_SELECTED =
  'bg-[var(--brand-tint)] border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold';
const SOFT_UNSELECTED =
  'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 font-medium';

export function Step5IncomeExpatBlock({
  section5,
  onChange,
  section2,
  section3,
  section4,
}: Step5IncomeExpatBlockProps) {
  const registeredHouseholdMembers = useMemo(() => {
    const list: Array<{ id: string; name: string; relation: string }> = [
      {
        id: 'breadwinner',
        name: section2.fullName.trim() || 'عائل الأسرة',
        relation: 'عائل الأسرة',
      },
    ];

    if (section3.hasChildren) {
      section3.children.forEach((child, idx) => {
        list.push({
          id: child.id,
          name: child.name.trim() || `الابن / الابنة ${idx + 1}`,
          relation: 'الابن / الابنة',
        });
      });
    }

    if (section4.hasOtherRelatives) {
      section4.relatives.forEach((rel, idx) => {
        list.push({
          id: rel.id,
          name: rel.fullNameQuad.trim() || `فرد مقيم ${idx + 1}`,
          relation: rel.relationToBreadwinner,
        });
      });
    }

    return list;
  }, [section2.fullName, section3, section4]);

  const toggleExpatMember = (member: { id: string; name: string; relation: string }) => {
    const exists = section5.expatMembers.some((m) => m.memberId === member.id);
    const nextList = exists
      ? section5.expatMembers.filter((m) => m.memberId !== member.id)
      : [
          ...section5.expatMembers,
          {
            memberId: member.id,
            memberName: member.name,
            memberRelation: member.relation,
            expatSituationDescription: '',
          },
        ];

    onChange({ ...section5, expatMembers: nextList });
  };

  const updateExpatSituation = (memberId: string, desc: string) => {
    onChange({
      ...section5,
      expatMembers: section5.expatMembers.map((m) =>
        m.memberId === memberId ? { ...m, expatSituationDescription: desc } : m
      ),
    });
  };

  return (
    <>
      <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-4">
        <h4 className="text-xs font-bold text-slate-800 border-b border-slate-100 pb-2">
          الدخل الشهري للأسرة
        </h4>

        <Step5IncomeSourcesCards section5={section5} onChange={onChange} />

        <VoiceDictationField
          fieldKey="step5_incomeSources"
          fieldId="field-s5-income-sources"
          label="تفاصيل إضافية عن مصادر الدخل"
          required
          value={section5.incomeSourcesDescription}
          onChange={(val) => onChange({ ...section5, incomeSourcesDescription: val })}
          placeholder="مثال: معاش تكافل وكرامة 650 ج.م + يوميات غير منتظمة..."
        />
      </div>

      <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold text-slate-800 block">
              هل يوجد فرد من الأسرة مغترب؟ (يعمل في محافظة أخرى أو خارج البلاد)
            </span>
            <span className="text-[11px] text-slate-500">
              اختر الأفراد المغتربين من أفراد الأسرة المسجلين بالاستمارة
            </span>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onChange({ ...section5, hasExpatMember: true })}
              className={`px-4 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                section5.hasExpatMember
                  ? SOFT_SELECTED
                  : 'border-transparent text-slate-600 hover:bg-white font-medium'
              }`}
            >
              نعم
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({ ...section5, hasExpatMember: false, expatMembers: [] })
              }
              className={`px-4 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                !section5.hasExpatMember
                  ? SOFT_SELECTED
                  : 'border-transparent text-slate-600 hover:bg-white font-medium'
              }`}
            >
              لا
            </button>
          </div>
        </div>

        {section5.hasExpatMember && (
          <div className="pt-2 border-t border-slate-100 space-y-3">
            <div id="field-s5-expat-members" className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                حدّد الفرد المغترب من أفراد الأسرة:
              </label>
              <div className="flex flex-wrap gap-1.5">
                {registeredHouseholdMembers.map((mem) => {
                  const selected = section5.expatMembers.some((m) => m.memberId === mem.id);
                  return (
                    <button
                      key={mem.id}
                      type="button"
                      onClick={() => toggleExpatMember(mem)}
                      className={`px-3 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                        selected ? SOFT_SELECTED : SOFT_UNSELECTED
                      }`}
                    >
                      {mem.name} ({mem.relation})
                    </button>
                  );
                })}
              </div>
            </div>

            {section5.expatMembers.length > 0 && (
              <div className="space-y-2.5">
                {section5.expatMembers.map((exp) => (
                  <div
                    key={exp.memberId}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1"
                  >
                    <label className="block text-xs font-bold text-slate-800">
                      صف وضعه في الغربة — {exp.memberName} ({exp.memberRelation})
                    </label>
                    <input
                      id={`field-s5-expat-${exp.memberId}`}
                      type="text"
                      value={exp.expatSituationDescription}
                      onChange={(e) =>
                        updateExpatSituation(exp.memberId, e.target.value)
                      }
                      placeholder="مكان الاغتراب، طبيعة عمله، وهل يرسل مساعدة للأسرة..."
                      className="w-full h-10 px-3 text-xs font-semibold bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-[var(--brand-primary)]"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
