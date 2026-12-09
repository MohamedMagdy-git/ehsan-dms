'use client';

import React from 'react';
import { Banknote, FileSearch, Scale } from 'lucide-react';
import { IhsanLogo } from '@/components/ui/ihsan-logo';

interface OperationalPillar {
  id: string;
  text: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

const OPERATIONAL_PILLARS: OperationalPillar[] = [
  {
    id: 'field-audit',
    text: 'إدارة الحالات واستخراج كشوفات النزول الميداني للباحث',
    icon: FileSearch,
  },
  {
    id: 'smart-scoring',
    text: 'حساب آلي لنسبة العجز المالي ودرجة الأولوية',
    icon: Scale,
  },
  {
    id: 'transparent-cycles',
    text: 'تنظيم كشوفات الصرف ومتابعة الميزانية الشهرية',
    icon: Banknote,
  },
];

export function LoginBrandPanel() {
  return (
    <aside
      aria-label="الهوية المؤسسية لمنظومة إحسان"
      className="hidden lg:flex flex-col justify-between relative overflow-hidden bg-gradient-to-br from-[#0F1B1F] via-[#121E22] to-[#004544] text-white p-12 xl:p-14 select-none"
    >
      {/* Subtle architectural radial glow, floating emerald-teal orbs & hairline grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,rgba(0,87,86,0.38),transparent_54%),radial-gradient(circle_at_85%_88%,rgba(0,107,106,0.22),transparent_48%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-4 -right-12 w-96 h-96 rounded-full bg-[radial-gradient(circle,rgba(94,234,212,0.34)_0%,rgba(16,185,129,0.22)_38%,rgba(0,107,106,0.08)_65%,transparent_76%)] blur-2xl will-change-transform animate-orb-drift-a motion-reduce:animate-none"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-4 -left-12 w-[26rem] h-[26rem] rounded-full bg-[radial-gradient(circle,rgba(52,211,153,0.30)_0%,rgba(20,184,166,0.20)_40%,rgba(0,87,86,0.08)_66%,transparent_76%)] blur-3xl will-change-transform animate-orb-drift-b motion-reduce:animate-none"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.04] bg-[linear-gradient(to_right,#ffffff_1px,transparent_1px),linear-gradient(to_bottom,#ffffff_1px,transparent_1px)] bg-[size:48px_48px]"
      />

      {/* Top Brand Mark */}
      <div className="relative z-10 inline-flex w-fit items-center gap-3.5 overflow-hidden rounded-xl px-2.5 py-1.5 -mx-2.5 -my-1.5">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-y-2 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent brand-light-sweep-periodic motion-reduce:hidden motion-reduce:animate-none"
        />
        <IhsanLogo variant="white" className="w-9 h-9 relative z-10" />
        <div className="relative z-10">
          <span className="inline-block py-0.5 text-lg font-bold tracking-tight leading-tight text-white">
            منظومة إحسان
          </span>
          <span className="block text-xs text-white/75 mt-0.5">
            كفالة ودعم الأسر
          </span>
        </div>
      </div>

      {/* Central Headline & Floating Glass Card */}
      <div className="relative z-10 max-w-lg my-auto py-10 space-y-8">
        <div className="space-y-3">
          <h2 className="text-3xl xl:text-[34px] font-bold text-white leading-[1.38] tracking-tight [text-wrap:balance]">
            إدارة وتخصيص المساعدات بدقة وعدالة
          </h2>
          <p className="text-sm text-white/70 leading-relaxed max-w-md">
            منظومة ذكية لمتابعة الأبحاث الميدانية وتخصيص المساعدات الشهرية لمستحقيها.
          </p>
        </div>

        {/* Floating Glass Card */}
        <div className="rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/12 shadow-[0_24px_48px_-14px_rgba(0,0,0,0.35)] divide-y divide-white/10">
          {OPERATIONAL_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.id}
                className="px-5 py-4 flex items-center gap-3.5"
              >
                <div className="w-9 h-9 rounded-xl bg-white/[0.08] border border-white/10 flex items-center justify-center shrink-0">
                  <Icon size={18} className="text-teal-200" />
                </div>
                <p className="text-sm font-medium text-white/95 leading-snug">
                  {pillar.text}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Institutional Descriptor */}
      <div className="relative z-10 flex items-center justify-between text-xs text-white/50">
        <span>بوابة الإدارة والرقابة الداخلية</span>
        <span>وصول مصرح به للمشرفين فقط</span>
      </div>
    </aside>
  );
}
