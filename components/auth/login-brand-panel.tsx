'use client';

import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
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
    text: 'فحص حالة كل أسرة ميدانياً للتأكد من احتياجها الفعلي واستحقاقها للدعم',
    icon: FileSearch,
  },
  {
    id: 'smart-scoring',
    text: 'حساب العجز الشهري وترتيب الأولوية لدعم الإدارة في قرار الاعتماد',
    icon: Scale,
  },
  {
    id: 'transparent-cycles',
    text: 'إدارة الخزينة وتوزيع الميزانية وإصدار كشوف الصرف للباحثين',
    icon: Banknote,
  },
];

const ENTRANCE_EASE = [0.22, 1, 0.36, 1] as const;

export function LoginBrandPanel() {
  const prefersReducedMotion = useReducedMotion();
  const [scaleHoverCount, setScaleHoverCount] = useState(0);
  const [isShimming, setIsShimming] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion) return;

    let resetTimer: number | undefined;

    const triggerShimmer = () => {
      setIsShimming(true);
      if (resetTimer !== undefined) {
        window.clearTimeout(resetTimer);
      }
      resetTimer = window.setTimeout(() => {
        setIsShimming(false);
      }, 1100);
    };

    const initialTimer = window.setTimeout(triggerShimmer, 900);
    const intervalTimer = window.setInterval(triggerShimmer, 4500);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalTimer);
      if (resetTimer !== undefined) {
        window.clearTimeout(resetTimer);
      }
    };
  }, [prefersReducedMotion]);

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
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.36, delay: 0.04, ease: ENTRANCE_EASE }
        }
        className="relative z-10 inline-flex w-fit items-center gap-3.5 motion-reduce:transition-none motion-reduce:transform-none"
      >
        <IhsanLogo
          variant="white"
          shimmerActive={isShimming && !prefersReducedMotion}
          className="w-9 h-9"
        />
        <div>
          <span
            className={`inline-block py-0.5 text-lg font-bold tracking-tight leading-tight ${
              isShimming && !prefersReducedMotion
                ? 'bg-[linear-gradient(110deg,#ffffff_38%,#99f6e4_46%,#5eead4_50%,#99f6e4_54%,#ffffff_62%)] [background-size:300%_100%] [background-position:100%_0] bg-clip-text text-transparent will-change-[background-position] [animation:ehsan-hover-sweep_0.85s_cubic-bezier(0.22,1,0.36,1)_1_forwards] motion-reduce:bg-none motion-reduce:text-white motion-reduce:animate-none'
                : 'text-white'
            }`}
          >
            منظومة إحسان
          </span>
          <span className="block text-xs text-white/75 mt-0.5">
            كفالة ودعم الأسر
          </span>
        </div>
      </motion.div>

      {/* Central Headline & Floating Glass Card */}
      <div className="relative z-10 max-w-lg my-auto py-10 space-y-8">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.38, delay: 0.12, ease: ENTRANCE_EASE }
          }
          className="space-y-3 motion-reduce:transition-none motion-reduce:transform-none"
        >
          <h2 className="text-3xl xl:text-[34px] font-bold text-white leading-[1.38] tracking-tight [text-wrap:balance]">
            حوكمة المساعدات ورعاية الأسر المستحقة
          </h2>
          <p className="text-sm text-white/70 leading-relaxed max-w-md">
            منظومة متكاملة تربط الباحثين الميدانيين بالإدارة لفحص الحالات بدقة، وضمان وصول كل مساعدة إلى مستحقها الفعلي.
          </p>
        </motion.div>

        {/* Floating Glass Card */}
        <div className="rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/12 shadow-[0_24px_48px_-14px_rgba(0,0,0,0.35)] divide-y divide-white/10 overflow-hidden">
          {OPERATIONAL_PILLARS.map((pillar, idx) => {
            const Icon = pillar.icon;
            const isBalanceCard = pillar.id === 'smart-scoring';

            return (
              <motion.div
                key={pillar.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { duration: 0.34, delay: 0.2 + idx * 0.09, ease: ENTRANCE_EASE }
                }
                onMouseEnter={
                  isBalanceCard && !prefersReducedMotion
                    ? () => setScaleHoverCount((count) => count + 1)
                    : undefined
                }
                className="group px-5 py-4 flex items-center gap-3.5 transition-colors duration-200 hover:bg-white/[0.03] motion-reduce:transition-none motion-reduce:transform-none"
              >
                <div className="w-9 h-9 rounded-xl bg-white/[0.08] border border-white/10 group-hover:bg-white/[0.15] group-hover:border-white/25 transition-colors duration-200 motion-reduce:transition-none flex items-center justify-center shrink-0">
                  {isBalanceCard ? (
                    <motion.span
                      key={scaleHoverCount}
                      initial={scaleHoverCount > 0 && !prefersReducedMotion ? { rotate: 0 } : false}
                      animate={
                        scaleHoverCount > 0 && !prefersReducedMotion
                          ? { rotate: [0, -6, 4, 0] }
                          : { rotate: 0 }
                      }
                      transition={
                        scaleHoverCount > 0 && !prefersReducedMotion
                          ? { duration: 0.55, times: [0, 0.36, 0.72, 1], ease: 'easeInOut' }
                          : { duration: 0 }
                      }
                      className="inline-flex items-center justify-center motion-reduce:transition-none motion-reduce:transform-none"
                    >
                      <Icon size={18} className="text-teal-200" />
                    </motion.span>
                  ) : (
                    <Icon size={18} className="text-teal-200" />
                  )}
                </div>
                <p className="text-sm font-medium text-white/95 leading-snug">
                  {pillar.text}
                </p>
              </motion.div>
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
