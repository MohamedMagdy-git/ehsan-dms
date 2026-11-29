'use client';

import React from 'react';
import { motion, MotionConfig } from 'motion/react';
import { useApp } from '@/context/app-context';
import { useAuth } from '@/context/auth-context';
import { useScopedData } from '@/hooks/use-scoped-data';
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  HeartHandshake,
  Calculator,
  UserCheck,
  FileSpreadsheet,
  Sliders,
  ChevronRight,
  ChevronLeft,
  Zap,
  ShieldCheck,
  HandHeart,
  Wallet,
  ArrowLeftRight,
  BookOpenCheck,
} from 'lucide-react';
import { NAVIGATION_SECTIONS } from '@/lib/navigation-config';
import { normalizeCaseStatus } from '@/lib/case-status';
import { useOnlineStatus } from '@/hooks/use-online-status';
import { PWAInstallWidget } from './pwa-install-widget';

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

  const { user, switchDemoUser } = useAuth();
  const { isResearcherPOV, researcherMetrics } = useScopedData();
  const { isOnline } = useOnlineStatus();

  const pendingReviewCount =
    cases?.filter(
      (c) => normalizeCaseStatus(c.status, c.isVisitOverdue) === 'pending_review'
    ).length ?? 0;

  interface NavItem {
    id: string;
    label: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
    badge?: string | number | null;
    badgeUrgent?: boolean;
    comingSoon?: boolean;
  }

  interface NavGroup {
    id: string;
    title: string;
    items: NavItem[];
  }

  const adminNavGroups: NavGroup[] = [
    {
      id: 'overview',
      title: 'نظرة عامة',
      items: [
        {
          id: 'dashboard',
          label: NAVIGATION_SECTIONS.dashboard.sidebarLabel,
          icon: LayoutDashboard,
          badge: null,
        },
      ],
    },
    {
      id: 'beneficiaries',
      title: 'البحث والحالات',
      items: [
        {
          id: 'cases',
          label: NAVIGATION_SECTIONS.cases.sidebarLabel,
          icon: Users,
          badge: metrics.totalCases,
        },
        {
          id: 'research',
          label: NAVIGATION_SECTIONS.research.sidebarLabel,
          icon: ClipboardList,
          badge:
            metrics.overdueVisitsCases > 0
              ? `${metrics.overdueVisitsCases} متأخر`
              : null,
          badgeUrgent: metrics.overdueVisitsCases > 0,
        },
        {
          id: 'cases-review',
          label: NAVIGATION_SECTIONS['cases-review'].sidebarLabel,
          icon: ShieldCheck,
          badge: pendingReviewCount > 0 ? `${pendingReviewCount}` : null,
        },
        {
          id: 'researcher-profile',
          label: NAVIGATION_SECTIONS['researcher-profile'].sidebarLabel,
          icon: UserCheck,
          badge: null,
        },
        {
          id: 'researcher-guide',
          label: NAVIGATION_SECTIONS['researcher-guide'].sidebarLabel,
          icon: BookOpenCheck,
          badge: null,
        },
      ],
    },
    {
      id: 'budget_funding',
      title: 'الميزانية والتمويل',
      items: [
        {
          id: 'donations',
          label: NAVIGATION_SECTIONS.donations.sidebarLabel,
          icon: HeartHandshake,
          badge: null,
        },
        {
          id: 'fast-track',
          label: NAVIGATION_SECTIONS['fast-track'].sidebarLabel,
          icon: Zap,
          badge: null,
          comingSoon: true,
        },
        {
          id: 'allocation',
          label: NAVIGATION_SECTIONS.allocation.sidebarLabel,
          icon: Calculator,
          badge: null,
        },
        {
          id: 'donor-portal',
          label: NAVIGATION_SECTIONS['donor-portal'].sidebarLabel,
          icon: UserCheck,
          badge: null,
          comingSoon: true,
        },
      ],
    },
    {
      id: 'reports_governance',
      title: 'التقارير والضبط',
      items: [
        {
          id: 'reports',
          label: NAVIGATION_SECTIONS.reports.sidebarLabel,
          icon: FileSpreadsheet,
          badge: null,
        },
        {
          id: 'settings',
          label: NAVIGATION_SECTIONS.settings.sidebarLabel,
          icon: Sliders,
          badge: null,
        },
      ],
    },
  ];

  const researcherNavGroups: NavGroup[] = [
    {
      id: 'researcher_overview',
      title: 'نظرة عامة',
      items: [
        {
          id: 'dashboard',
          label: 'الرئيسية',
          icon: LayoutDashboard,
          badge: null,
        },
      ],
    },
    {
      id: 'researcher_field',
      title: 'العمل الميداني والعهدة',
      items: [
        {
          id: 'research',
          label: 'حالاتي وزياراتي',
          icon: ClipboardList,
          badge:
            researcherMetrics.awaitingVisitCount > 0
              ? `${researcherMetrics.awaitingVisitCount}`
              : null,
          badgeUrgent:
            researcherMetrics.needsRevisionCount > 0 ||
            researcherMetrics.overdueVisitsCount > 0,
        },
        {
          id: 'my-custody',
          label: NAVIGATION_SECTIONS['my-custody'].sidebarLabel,
          icon: Wallet,
          badge:
            researcherMetrics.approvedReadyForDeliveryCount > 0
              ? `${researcherMetrics.approvedReadyForDeliveryCount}`
              : null,
        },
      ],
    },
    {
      id: 'researcher_account',
      title: 'حسابي والإرشاد',
      items: [
        {
          id: 'researcher-profile',
          label: 'ملفي وإنجازاتي',
          icon: UserCheck,
          badge: null,
        },
        {
          id: 'researcher-guide',
          label: 'دليل الباحث',
          icon: BookOpenCheck,
          badge: null,
        },
      ],
    },
  ];

  const navGroups = isResearcherPOV ? researcherNavGroups : adminNavGroups;

  const visibleGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        currentSessionProfile.allowedTabs.includes(item.id)
      ),
    }))
    .filter((group) => group.items.length > 0);

  const handleToggleMobileRole = () => {
    const nextRole = isResearcherPOV ? 'admin' : 'researcher';
    switchDemoUser(nextRole);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs z-40 lg:hidden animate-in fade-in duration-200"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 right-0 z-50 bg-[#005756] text-white flex flex-col transition-all duration-200 border-l border-teal-900/40 shadow-2xl shadow-teal-950/20 ${
          collapsed ? 'w-20' : 'w-72'
        } ${mobileOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div
          className={`h-16 flex items-center border-b border-white/10 shrink-0 ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          {!collapsed ? (
            <>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[14px] bg-white/[0.08] backdrop-blur-md border border-white/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.25),0_8px_16px_-4px_rgba(0,0,0,0.3)] flex items-center justify-center relative overflow-hidden shrink-0">
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 m-auto w-5 h-5 rounded-full bg-emerald-400/25 blur-sm pointer-events-none"
                  />
                  <HandHeart size={20} className="relative z-10 text-white" />
                </div>
                <div>
                  <h1 className="font-bold text-base leading-tight tracking-tight text-white">
                    منظومة إحسان
                  </h1>
                  <p className="text-xs text-teal-100/70 mt-0.5">
                    {isResearcherPOV ? 'بوابة الباحث' : 'كفالة ودعم الأسر'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onToggleCollapse}
                className="hidden lg:flex items-center justify-center w-7 h-7 rounded-lg text-teal-200 hover:text-white hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
                title="تصغير القائمة"
                aria-label="تصغير القائمة"
              >
                <ChevronRight size={18} />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="flex items-center justify-center w-11 h-11 rounded-xl bg-teal-500/10 border border-teal-400/20 text-teal-200 hover:text-white hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
              title="توسيع القائمة"
              aria-label="توسيع القائمة"
            >
              <ChevronLeft size={19} />
            </button>
          )}
        </div>

        {/* Categorized Navigation Groups */}
        <MotionConfig reducedMotion="user">
          <nav
            className={`flex-1 py-3 space-y-2.5 overflow-y-auto ${
              collapsed ? 'px-2' : 'px-2.5'
            }`}
          >
            {visibleGroups.map((group, groupIdx) => (
              <div key={group.id} className="space-y-1">
                {groupIdx > 0 && collapsed && (
                  <div className="w-8 mx-auto border-t border-teal-800/50 my-2" />
                )}

                {!collapsed && (
                  <div className="px-3 pt-2 pb-0.5 text-[10.5px] font-bold text-teal-300/70 tracking-wider">
                    {group.title}
                  </div>
                )}

                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isDisabled = Boolean(item.comingSoon);
                  const isActive = !isDisabled && activeSection === item.id;
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      disabled={isDisabled}
                      aria-disabled={isDisabled || undefined}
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
                          ? 'text-teal-100/45 cursor-not-allowed'
                          : isActive
                          ? 'text-white font-semibold cursor-pointer'
                          : 'text-teal-100/80 hover:bg-white/[0.06] hover:text-white cursor-pointer'
                      }`}
                      title={
                        collapsed
                          ? isDisabled
                            ? `${item.label} (قريباً)`
                            : item.label
                          : undefined
                      }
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
                          className="absolute inset-0 bg-white/10 backdrop-blur-xs rounded-xl border border-white/5 pointer-events-none"
                        />
                      )}
                      <Icon
                        size={19}
                        className={`relative z-10 shrink-0 transition-colors ${
                          isDisabled
                            ? 'text-teal-200/40'
                            : isActive
                            ? 'text-white'
                            : 'text-teal-200/75 group-hover:text-white'
                        }`}
                      />
                      {!collapsed && (
                        <span className="relative z-10 flex-1 truncate tracking-tight">
                          {item.label}
                        </span>
                      )}
                      {!collapsed && isDisabled && (
                        <span className="relative z-10 text-[10px] px-2 py-0.5 rounded-full shrink-0 font-medium bg-white/[0.08] text-teal-100/75 border border-white/10">
                          قريباً
                        </span>
                      )}
                      {!collapsed && !isDisabled && item.badge !== null && (
                        <span
                          className={`relative z-10 text-[11px] px-2 py-0.5 rounded-full tabular-nums shrink-0 font-medium border ${
                            item.badgeUrgent
                              ? 'bg-rose-500/15 text-rose-200 border-rose-400/25'
                              : 'bg-white/[0.08] text-teal-100/85 border-white/10'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            ))}
          </nav>
        </MotionConfig>

        {/* Custom PWA Install Widget */}
        <PWAInstallWidget collapsed={collapsed} />

        {/* Mobile Drawer Footer User Profile Card + Demo Role Switcher */}
        <div className="mt-auto lg:hidden px-2.5 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] border-t border-white/10 shrink-0">
          <div
            className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-2.5 mx-1 transition-all"
            aria-label={`${user.name} - ${user.badgeLabel}`}
          >
            <div className="flex items-center gap-3">
              <div className="relative w-9 h-9 rounded-full bg-white/20 text-white flex items-center justify-center font-bold text-sm shrink-0">
                <span>{user.avatarInitial}</span>
                <span
                  title={isOnline ? 'متصل بالإنترنت' : 'غير متصل بالإنترنت'}
                  aria-label={isOnline ? 'متصل بالإنترنت' : 'غير متصل بالإنترنت'}
                  className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-[#005756] transition-colors duration-200 ${
                    isOnline ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
                  }`}
                />
              </div>

              {!collapsed && (
                <div className="flex flex-col justify-center text-right min-w-0 flex-1">
                  <span className="text-white font-semibold text-sm leading-tight truncate">
                    {user.name}
                  </span>
                  <span className="text-emerald-100/70 text-xs font-normal leading-tight mt-0.5 truncate">
                    {user.badgeLabel}
                  </span>
                </div>
              )}
            </div>

            {!collapsed && (
              <button
                type="button"
                onClick={handleToggleMobileRole}
                className="w-full mt-2.5 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 active:scale-[0.98] border border-white/15 text-xs font-medium text-white/95 transition-all cursor-pointer"
              >
                <span className="truncate">
                  {isResearcherPOV
                    ? 'العودة لمنظور المدير التنفيذي'
                    : 'التبديل لمنظور الباحث الميداني'}
                </span>
                <ArrowLeftRight
                  size={14}
                  className="text-emerald-100/80 shrink-0"
                  aria-hidden="true"
                />
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
