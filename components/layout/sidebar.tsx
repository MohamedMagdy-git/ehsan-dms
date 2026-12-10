'use client';

import React from 'react';
import { motion, MotionConfig } from 'motion/react';
import { useApp } from '@/context/app-context';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { normalizeCaseStatus } from '@/lib/case-status';
import { useOnlineStatus } from '@/hooks/use-online-status';
import { IhsanLogo } from '@/components/ui/ihsan-logo';
import { PWAInstallWidget } from './pwa-install-widget';
import { buildAdminNavGroups } from './sidebar-nav-data';
import { SidebarProfileCard } from './sidebar-profile-card';
import { CollapsedSidebarTooltip } from './collapsed-sidebar-tooltip';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const {
    activeSection,
    setActiveSection,
    metrics,
    currentSessionProfile,
    cases,
  } = useApp();

  const { isOnline } = useOnlineStatus();

  const pendingReviewCount =
    cases?.filter(
      (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'pending_review'
    ).length ?? 0;

  const adminNavGroups = buildAdminNavGroups({
    overdueVisitsCases: metrics.overdueVisitsCases,
    pendingReviewCount,
  });

  const visibleGroups = adminNavGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        currentSessionProfile.allowedTabs.includes(item.id)
      ),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs z-[45] lg:hidden animate-in fade-in duration-200"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 right-0 h-dvh lg:h-auto z-[48] lg:z-30 bg-[var(--brand-sidebar)] text-white flex flex-col shadow-none transition-all duration-200 border-l border-white/10 ${
          collapsed ? 'w-20' : 'w-72'
        } ${mobileOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div
          className={`h-16 flex items-center shrink-0 ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          {!collapsed ? (
            <>
              <div className="group flex items-center gap-3 cursor-default min-w-0">
                <IhsanLogo variant="white" hoverShimmer className="w-9 h-9 shrink-0" />
                <div className="min-w-0">
                  <h1 className="inline-block py-0.5 font-bold text-base leading-tight tracking-tight text-white brand-hover-shimmer">
                    منظومة إحسان
                  </h1>
                  <p className="text-xs text-white/70 mt-0.5">
                    كفالة ودعم الأسر
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onToggleCollapse}
                className="hidden lg:flex items-center justify-center w-7 h-7 rounded-lg text-white/70 hover:text-white hover:bg-white/10 active:scale-95 transition-all cursor-pointer shrink-0"
                title="تصغير القائمة"
                aria-label="تصغير القائمة"
              >
                <ChevronRight size={18} />
              </button>
            </>
          ) : (
            <CollapsedSidebarTooltip enabled={collapsed} label="توسيع القائمة">
              <button
                type="button"
                onClick={onToggleCollapse}
                className="flex items-center justify-center w-11 h-11 rounded-xl bg-white/10 border border-white/15 text-white/80 hover:text-white hover:bg-white/15 active:scale-95 transition-all cursor-pointer"
                aria-label="توسيع القائمة"
              >
                <ChevronLeft size={19} />
              </button>
            </CollapsedSidebarTooltip>
          )}
        </div>

        {/* Categorized Navigation Groups */}
        <MotionConfig reducedMotion="user">
          <nav
            className={`flex-1 min-h-0 py-3 space-y-2.5 overflow-y-auto ${
              collapsed ? 'px-2' : 'px-2.5'
            }`}
          >
            {visibleGroups.map((group, groupIdx) => (
              <div key={group.id} className="space-y-1">
                {groupIdx > 0 && collapsed && (
                  <div className="w-8 mx-auto border-t border-white/10 my-2" />
                )}

                {!collapsed && (
                  <div className="px-3 pt-2 pb-0.5 text-[10.5px] font-bold text-white/55 tracking-wider">
                    {group.title}
                  </div>
                )}

                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isDisabled = Boolean(item.comingSoon);
                  const isActive = !isDisabled && activeSection === item.id;
                  const tooltipBadge = isDisabled
                    ? 'قريباً'
                    : item.badge !== null
                    ? item.badge
                    : null;
                  return (
                    <CollapsedSidebarTooltip
                      key={item.id}
                      enabled={collapsed}
                      label={item.label}
                      badge={tooltipBadge}
                      className={collapsed ? 'flex justify-center' : 'w-full'}
                    >
                      <motion.button
                        type="button"
                        disabled={isDisabled}
                        aria-disabled={isDisabled || undefined}
                        aria-label={collapsed ? item.label : undefined}
                        whileTap={!isDisabled ? { scale: 0.97 } : undefined}
                        onClick={() => {
                          if (isDisabled) return;
                          setActiveSection(item.id);
                          onCloseMobile();
                        }}
                        className={`group rounded-xl text-sm font-medium transition-colors duration-150 relative ${
                          collapsed
                            ? 'w-11 h-11 mx-auto flex items-center justify-center'
                            : 'w-full flex items-center gap-3 px-3 py-2 text-right'
                        } ${
                          isDisabled
                            ? 'text-white/40 cursor-not-allowed'
                            : isActive
                            ? 'text-white font-semibold cursor-pointer'
                            : 'text-white/80 hover:bg-white/10 hover:text-white cursor-pointer'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="active-sidebar-pill"
                            aria-hidden="true"
                            transition={{
                              type: 'spring',
                              stiffness: 420,
                              damping: 36,
                              mass: 0.7,
                            }}
                            className="absolute inset-0 bg-white/15 rounded-xl border border-white/15 pointer-events-none"
                          />
                        )}
                        <Icon
                          size={19}
                          className={`relative z-10 shrink-0 transition-colors ${
                            isDisabled
                              ? 'text-white/35'
                              : isActive
                              ? 'text-[var(--brand-sidebar-icon-active)]'
                              : 'text-white/75 group-hover:text-white'
                          }`}
                        />
                        {!collapsed && (
                          <span className="relative z-10 flex-1 truncate tracking-tight">
                            {item.label}
                          </span>
                        )}
                        {!collapsed && isDisabled && (
                          <span className="relative z-10 text-[10px] px-2 py-0.5 rounded-full shrink-0 font-medium bg-white/10 backdrop-blur-md border border-white/20 text-white/80 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]">
                            قريباً
                          </span>
                        )}
                        {!collapsed && !isDisabled && item.badge !== null && (
                          <span
                            className={`relative z-10 min-w-[22px] h-5 px-1.5 inline-flex items-center justify-center rounded-full text-xs font-medium tabular-nums select-none transition-all ${
                              item.badgeUrgent
                                ? 'bg-rose-500/20 backdrop-blur-md border border-rose-400/30 text-rose-100 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]'
                                : 'bg-white/10 backdrop-blur-md border border-white/20 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)]'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </motion.button>
                    </CollapsedSidebarTooltip>
                  );
                })}
              </div>
            ))}
          </nav>
        </MotionConfig>

        {/* Custom PWA Install Widget */}
        <PWAInstallWidget collapsed={collapsed} />

        {/* Sidebar Footer Account & Logout Glass Card */}
        <SidebarProfileCard collapsed={collapsed} isOnline={isOnline} />
      </aside>
    </>
  );
}
