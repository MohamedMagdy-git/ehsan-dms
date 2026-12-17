'use client';

import React, { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { AuthProvider } from '@/context/auth-context';
import { AppProvider, useApp } from '@/context/app-context';
import { AuthGate } from '@/components/auth/auth-gate';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { BrandedSplash } from '@/components/common/branded-splash';
import PageLoading from './loading';
import { Footer } from '@/components/layout/footer';
import { MobileBottomNav } from '@/components/layout/mobile-bottom-nav';
import { ModalChunkLoader } from '@/components/common/dynamic-chunk-loader';
import { ChunkErrorBoundary } from '@/components/common/chunk-error-boundary';
import { retryDynamicImport } from '@/lib/dynamic-with-retry';

interface NavigatorWithConnection extends Navigator {
  connection?: {
    saveData?: boolean;
  };
}

const loadDashboardView = () =>
  retryDynamicImport(() => import('@/components/dashboard/dashboard-view').then((m) => m.DashboardView));
const loadCasesView = () =>
  retryDynamicImport(() => import('@/components/cases/cases-view').then((m) => m.CasesView));
const loadResearchView = () =>
  retryDynamicImport(() => import('@/components/research/research-view').then((m) => m.ResearchView));
const loadResearcherProfileView = () =>
  retryDynamicImport(() =>
    import('@/components/research/researcher-profile-view').then((m) => m.ResearcherProfileView)
  );
const loadDonationsView = () =>
  retryDynamicImport(() => import('@/components/donations/donations-view').then((m) => m.DonationsView));
const loadAllocationView = () =>
  retryDynamicImport(() => import('@/components/allocation/allocation-view').then((m) => m.AllocationView));
const loadDonorPortalView = () =>
  retryDynamicImport(() => import('@/components/donor-portal/donor-portal-view').then((m) => m.DonorPortalView));
const loadReportsView = () =>
  retryDynamicImport(() => import('@/components/reports/reports-view').then((m) => m.ReportsView));
const loadSettingsView = () =>
  retryDynamicImport(() => import('@/components/settings/settings-view').then((m) => m.SettingsView));

const INITIAL_SECTION_LOADERS: Record<string, () => Promise<unknown>> = {
  dashboard: loadDashboardView,
  research: loadResearchView,
  'researcher-profile': loadResearcherProfileView,
  cases: loadCasesView,
  donations: loadDonationsView,
  allocation: loadAllocationView,
  'donor-portal': loadDonorPortalView,
  reports: loadReportsView,
  settings: loadSettingsView,
};

const DashboardView = dynamic(loadDashboardView, {
  ssr: false,
  loading: () => <PageLoading fullScreen={false} />,
});
const CasesView = dynamic(loadCasesView, {
  ssr: false,
  loading: () => <PageLoading fullScreen={false} />,
});
const ResearchView = dynamic(loadResearchView, {
  ssr: false,
  loading: () => <PageLoading fullScreen={false} />,
});
const ResearcherProfileView = dynamic(loadResearcherProfileView, {
  ssr: false,
  loading: () => <PageLoading fullScreen={false} />,
});
const DonationsView = dynamic(loadDonationsView, {
  ssr: false,
  loading: () => <PageLoading fullScreen={false} />,
});
const AllocationView = dynamic(loadAllocationView, {
  ssr: false,
  loading: () => <PageLoading fullScreen={false} />,
});
const DonorPortalView = dynamic(loadDonorPortalView, {
  ssr: false,
  loading: () => <PageLoading fullScreen={false} />,
});
const ReportsView = dynamic(loadReportsView, {
  ssr: false,
  loading: () => <PageLoading fullScreen={false} />,
});
const SettingsView = dynamic(loadSettingsView, {
  ssr: false,
  loading: () => <PageLoading fullScreen={false} />,
});

const CaseDetailsModal = dynamic(
  () => retryDynamicImport(() => import('@/components/cases/case-details-modal').then((m) => m.CaseDetailsModal)),
  { ssr: false, loading: () => <ModalChunkLoader /> }
);
const EditCaseModal = dynamic(
  () => retryDynamicImport(() => import('@/components/cases/edit-case-modal').then((m) => m.EditCaseModal)),
  { ssr: false, loading: () => <ModalChunkLoader /> }
);
const NewCaseModal = dynamic(
  () => retryDynamicImport(() => import('@/components/cases/new-case-modal').then((m) => m.NewCaseModal)),
  { ssr: false, loading: () => <ModalChunkLoader /> }
);
const NewDonationModal = dynamic(
  () => retryDynamicImport(() => import('@/components/donations/new-donation-modal').then((m) => m.NewDonationModal)),
  { ssr: false, loading: () => <ModalChunkLoader /> }
);
const CaseStudyModal = dynamic(
  () => retryDynamicImport(() => import('@/components/research/case-study-modal').then((m) => m.CaseStudyModal)),
  { ssr: false, loading: () => <ModalChunkLoader /> }
);

function MainApp() {
  const {
    activeSection,
    currentSessionProfile,
    isHydrated,
    selectedCaseId,
    editingCase,
    setEditingCase,
    isNewCaseModalOpen,
    setIsNewCaseModalOpen,
    newCaseDefaultResearcher,
    isNewDonationModalOpen,
    setIsNewDonationModalOpen,
    isFieldSurveyModalOpen,
  } = useApp();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isInitialViewReady, setIsInitialViewReady] = useState(false);
  const [hasCompletedInitialLoad, setHasCompletedInitialLoad] = useState(false);

  // Strict Route Guard by role's allowed tabs
  const isSectionAllowed =
    currentSessionProfile?.allowedTabs.includes(activeSection);
  const effectiveSection = isSectionAllowed
    ? activeSection
    : currentSessionProfile?.defaultTab || 'dashboard';

  const isDonorPortal = effectiveSection === 'donor-portal';
  const prevSectionRef = useRef(effectiveSection);
  const initialSectionRef = useRef(effectiveSection);

  useEffect(() => {
    let cancelled = false;
    let rafId: number | null = null;

    const markReady = () => {
      if (cancelled) return;
      rafId = window.requestAnimationFrame(() => {
        if (!cancelled) {
          setIsInitialViewReady(true);
        }
      });
    };

    const safetyTimer = window.setTimeout(() => {
      if (!cancelled) {
        setIsInitialViewReady(true);
      }
    }, 4000);

    const initialLoader =
      INITIAL_SECTION_LOADERS[initialSectionRef.current] || loadDashboardView;

    void initialLoader()
      .catch(() => {})
      .finally(markReady);

    return () => {
      cancelled = true;
      window.clearTimeout(safetyTimer);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  useEffect(() => {
    if (hasCompletedInitialLoad || !isHydrated || !isInitialViewReady) return;
    const rafId = window.requestAnimationFrame(() => {
      setHasCompletedInitialLoad(true);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [hasCompletedInitialLoad, isHydrated, isInitialViewReady]);

  useEffect(() => {
    if (prevSectionRef.current !== effectiveSection) {
      prevSectionRef.current = effectiveSection;
      window.scrollTo({ top: 0, behavior: 'instant' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
  }, [effectiveSection]);

  // Silent idle preloading of core admin tabs and modals in production (respects online & saveData)
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return;

    const nav = navigator as NavigatorWithConnection;
    if (!navigator.onLine || nav.connection?.saveData) return;

    let cancelled = false;
    const stepTimers: number[] = [];

    const preloadQueue: Array<() => Promise<unknown>> = [
      () => import('@/components/cases/cases-view'),
      () => import('@/components/research/research-view'),
      () => import('@/components/allocation/allocation-view'),
      () => import('@/components/donations/donations-view'),
      () => import('@/components/reports/reports-view'),
      () => import('@/components/settings/settings-view'),
      () => import('@/components/cases/case-details-modal'),
      () => import('@/components/cases/edit-case-modal'),
      () => import('@/components/cases/new-case-modal'),
      () => import('@/components/donations/new-donation-modal'),
      () => import('@/components/research/case-study-modal'),
    ];

    const runPreloadQueue = () => {
      preloadQueue.forEach((loader, index) => {
        const timerId = window.setTimeout(() => {
          if (cancelled || !navigator.onLine || nav.connection?.saveData) return;
          void loader().catch(() => {});
        }, index * 280);
        stepTimers.push(timerId);
      });
    };

    let idleId: number | null = null;
    let startTimer: number | null = null;
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(runPreloadQueue, { timeout: 2500 });
    } else {
      startTimer = setTimeout(runPreloadQueue, 900) as unknown as number;
    }

    return () => {
      cancelled = true;
      if (idleId !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
      if (startTimer !== null) {
        clearTimeout(startTimer);
      }
      stepTimers.forEach((id) => clearTimeout(id));
    };
  }, []);

  return (
    <div className="min-h-screen bg-[var(--app-canvas)] flex flex-col text-slate-900 font-sans">
      {!hasCompletedInitialLoad && <BrandedSplash fullScreen />}
      {/* Sidebar */}
      {!isDonorPortal && (
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 overflow-x-clip transition-all duration-200 ${
          !isDonorPortal
            ? sidebarCollapsed
              ? 'lg:mr-20'
              : 'lg:mr-72'
            : 'mr-0'
        }`}
      >
        {/* Header */}
        <Header
          onOpenMobile={() => setMobileSidebarOpen(true)}
          onOpenNewCase={() => setIsNewCaseModalOpen(true)}
          onOpenNewDonation={() => setIsNewDonationModalOpen(true)}
          isMobileSidebarOpen={mobileSidebarOpen}
        />

        {/* View Content Viewport (Admin Perspective) */}
        <main className="flex-1 px-3.5 pt-3.5 sm:px-4 sm:pt-4 lg:px-8 lg:pt-8 max-w-7xl w-full mx-auto pb-28 md:pb-6">
          <ChunkErrorBoundary resetKey={effectiveSection}>
            {effectiveSection === 'dashboard' && <DashboardView />}
            {effectiveSection === 'research' && <ResearchView />}
            {effectiveSection === 'researcher-profile' && (
              <ResearcherProfileView />
            )}
            {effectiveSection === 'cases' && (
              <CasesView onOpenNewCase={() => setIsNewCaseModalOpen(true)} />
            )}
            {effectiveSection === 'donations' && (
              <DonationsView
                onOpenNewDonation={() => setIsNewDonationModalOpen(true)}
              />
            )}
            {effectiveSection === 'allocation' && <AllocationView />}
            {effectiveSection === 'donor-portal' && <DonorPortalView />}
            {effectiveSection === 'reports' && <ReportsView />}
            {effectiveSection === 'settings' && <SettingsView />}
          </ChunkErrorBoundary>
        </main>

        {/* Footer */}
        <Footer />

        {/* Mobile-First Fixed Bottom Navigation Bar */}
        <MobileBottomNav />
      </div>

      {/* Modals (mounted only when active to avoid eager chunk downloads) */}
      {selectedCaseId && <CaseDetailsModal />}
      {editingCase !== null && (
        <EditCaseModal
          caseItem={editingCase}
          isOpen={editingCase !== null}
          onClose={() => setEditingCase(null)}
        />
      )}
      {isNewCaseModalOpen && (
        <NewCaseModal
          isOpen={isNewCaseModalOpen}
          onClose={() => setIsNewCaseModalOpen(false)}
          defaultResearcherName={newCaseDefaultResearcher}
        />
      )}
      {isNewDonationModalOpen && (
        <NewDonationModal
          isOpen={isNewDonationModalOpen}
          onClose={() => setIsNewDonationModalOpen(false)}
        />
      )}
      {isFieldSurveyModalOpen && <CaseStudyModal />}
    </div>
  );
}

export default function Page() {
  return (
    <AuthProvider>
      <AuthGate portal="admin">
        <AppProvider>
          <MainApp />
        </AppProvider>
      </AuthGate>
    </AuthProvider>
  );
}
