'use client';

import React from 'react';
import { Banknote, HandHeart, MapPin, Scale } from 'lucide-react';

interface OperationalPillar {
  id: string;
  text: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

const OPERATIONAL_PILLARS: OperationalPillar[] = [
  {
    id: 'field-audit',
    text: 'تدقيق ميداني بالأدلة الصوتية والجغرافية.',
    icon: MapPin,
  },
  {
    id: 'smart-scoring',
    text: 'محرك تقييم ذكي يحدد أولويات الاحتياج تلقائياً.',
    icon: Scale,
  },
  {
    id: 'transparent-cycles',
    text: 'دورات صرف وتوزيع مالي منضبطة وشفافة.',
    icon: Banknote,
  },
];

export function LoginBrandPanel() {
  return (
    <aside
      aria-label="الهوية المؤسسية لمنظومة إحسان"
      className="hidden lg:flex flex-col justify-between relative overflow-hidden bg-gradient-to-br from-[#0F1B1F] via-[#121E22] to-[#004544] text-white p-12 xl:p-14 select-none"
    >
      {/* Subtle architectural radial glow & hairline grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,rgba(0,87,86,0.38),transparent_54%),radial-gradient(circle_at_85%_88%,rgba(0,107,106,0.22),transparent_48%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.04] bg-[linear-gradient(to_right,#ffffff_1px,transparent_1px),linear-gradient(to_bottom,#ffffff_1px,transparent_1px)] bg-[size:48px_48px]"
      />

      {/* Top Brand Mark */}
      <div className="relative z-10 flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
          <HandHeart size={22} className="text-white" />
        </div>
        <div>
          <span className="block text-lg font-bold tracking-tight text-white leading-tight">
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
            منصة تنفيذية موحدة لإدارة الحالات المستحقة، ومراجعة الأبحاث الميدانية،
            واعتماد دورات الدعم الشهري.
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
