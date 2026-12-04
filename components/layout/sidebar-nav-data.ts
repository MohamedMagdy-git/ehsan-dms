import React from 'react';
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  HeartHandshake,
  Calculator,
  UserCheck,
  FileSpreadsheet,
  Sliders,
  Zap,
  ShieldCheck,
  BookOpenCheck,
} from 'lucide-react';
import { NAVIGATION_SECTIONS } from '@/lib/navigation-config';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  badge?: string | number | null;
  badgeUrgent?: boolean;
  comingSoon?: boolean;
}

export interface NavGroup {
  id: string;
  title: string;
  items: NavItem[];
}

export interface NavGroupsParams {
  totalCases: number;
  overdueVisitsCases: number;
  pendingReviewCount: number;
}

export function buildAdminNavGroups({
  totalCases,
  overdueVisitsCases,
  pendingReviewCount,
}: NavGroupsParams): NavGroup[] {
  return [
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
          badge: totalCases,
        },
        {
          id: 'research',
          label: NAVIGATION_SECTIONS.research.sidebarLabel,
          icon: ClipboardList,
          badge: overdueVisitsCases > 0 ? `${overdueVisitsCases} متأخر` : null,
          badgeUrgent: overdueVisitsCases > 0,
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
}
