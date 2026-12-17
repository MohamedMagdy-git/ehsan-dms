'use client';

import React from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  HeartPulse,
  ShieldCheck,
  Stethoscope,
  Users,
} from 'lucide-react';
import {
  formatEgp,
  formatMembersCount,
  type DetailHealthItem,
  type DetailMemberItem,
} from './detail-helpers';

interface MembersTabProps {
  members: DetailMemberItem[];
}

export function MembersTab({ members }: MembersTabProps) {
  if (members.length === 0) {
    return (
      <div className="rounded-2xl bg-white border border-slate-200/70 p-6 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
        <Users size={20} className="text-slate-400" aria-hidden="true" />
        <span>لا توجد بيانات مسجلة لأفراد الأسرة.</span>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between px-1 text-xs text-slate-500">
        <span className="font-semibold text-slate-700">أفراد الأسرة المسجلون</span>
        <span className="tabular-nums font-medium">{formatMembersCount(members.length)}</span>
      </div>

      {members.map((member) => (
        <article
          key={member.id}
          className="rounded-2xl bg-white border border-slate-200/70 p-3.5 flex items-start gap-3"
        >
          {/* Age Circle */}
          <div
            className={`w-10 h-10 rounded-full shrink-0 flex flex-col items-center justify-center tabular-nums ${
              member.isHead
                ? 'bg-[#F0F7F7] text-[#005756]'
                : 'bg-slate-100 text-slate-700'
            }`}
            aria-label={member.age !== null ? `العمر ${member.age} سنة` : 'العمر غير محدد'}
          >
            <span className="text-xs font-bold leading-none">
              {member.age !== null ? member.age : '—'}
            </span>
            {member.age !== null && (
              <span className="text-[9px] leading-tight opacity-80">سنة</span>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 truncate">{member.name}</h3>
                <span className="inline-block text-[11px] font-semibold text-slate-500">
                  {member.roleLabel}
                </span>
              </div>

              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 whitespace-nowrap ${
                  member.docBadge.present
                    ? 'bg-[#F0F7F7] text-[#005756]'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                {member.docBadge.label}
              </span>
            </div>

            <div className="space-y-0.5 text-xs text-slate-600">
              <p className="leading-snug">{member.educationOrWork}</p>
              <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <HeartPulse size={12} className="text-slate-400 shrink-0" aria-hidden="true" />
                <span className="truncate">{member.healthSummary}</span>
              </p>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

interface HealthTabProps {
  records: DetailHealthItem[];
}

export function HealthTab({ records }: HealthTabProps) {
  if (records.length === 0) {
    return (
      <div className="rounded-2xl bg-white border border-slate-200/70 p-6 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
        <CheckCircle2 size={20} className="text-[#005756]" aria-hidden="true" />
        <p className="font-semibold text-slate-700">لا توجد حالات مرضية مزمنة مسجلة</p>
        <span>جميع أفراد الأسرة مسجلون بحالة صحية مستقرة.</span>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {records.map((item) => {
        const diseaseTitle =
          item.diseases.length > 0 ? item.diseases.join('، ') : 'حالة صحية مزمنة';

        return (
          <article
            key={item.id}
            className="rounded-2xl bg-white border border-slate-200/70 p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <Stethoscope size={15} className="text-[#005756] shrink-0" aria-hidden="true" />
                  <h3 className="text-sm font-bold text-slate-900 truncate">{diseaseTitle}</h3>
                </div>
                <p className="text-xs text-slate-500">
                  {item.memberName} · {item.roleLabel}
                </p>
              </div>

              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 whitespace-nowrap ${
                  item.hasProof
                    ? 'bg-[#F0F7F7] text-[#005756]'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                {item.hasProof ? (
                  <CheckCircle2 size={12} aria-hidden="true" />
                ) : (
                  <AlertCircle size={12} aria-hidden="true" />
                )}
                <span>{item.hasProof ? 'مُثبت بتقرير' : 'بانتظار إثبات'}</span>
              </span>
            </div>

            {item.description && (
              <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 rounded-xl px-3 py-2">
                {item.description}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
              <div className="rounded-xl bg-slate-50 px-3 py-2">
                <span className="text-[11px] text-slate-500 block">تكلفة العلاج الشهري</span>
                <span className="tabular-nums font-bold text-slate-800 mt-0.5 block">
                  {formatEgp(item.monthlyTreatmentCost)}
                </span>
              </div>

              <div className="rounded-xl bg-slate-50 px-3 py-2">
                <span className="text-[11px] text-slate-500 flex items-center gap-1">
                  <ShieldCheck size={12} className="text-slate-400" aria-hidden="true" />
                  <span>التغطية الصحية</span>
                </span>
                <span className="font-semibold text-slate-800 mt-0.5 block truncate">
                  {item.healthCoverage || 'غير محدد'}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Calendar size={13} className="text-slate-400" aria-hidden="true" />
                <span>تاريخ آخر تقرير طبي</span>
              </span>
              <span className="font-semibold text-slate-700 tabular-nums">
                {item.latestReportDate || 'غير محدد'}
              </span>
            </div>
          </article>
        );
      })}
    </div>
  );
}
