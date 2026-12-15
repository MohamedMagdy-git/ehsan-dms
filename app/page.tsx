'use client';

import React, { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { AuthProvider } from '@/context/auth-context';
import { AppProvider, useApp } from '@/context/app-context';
import { AuthGate } from '@/components/auth/auth-gate';
import { Header } from '@/components/layout/header';
import { GlobalConnectivityBanner } from '@/components/common/global-connectivity-banner';
import PageLoading from './loading';
import { Footer } from '@/components/layout/footer';
import { MobileBottomNav } from '@/components/layout/mobile-bottom-nav';
import { ModalChunkLoader } from '@/components/common/dynamic-chunk-loader';
import { ChunkErrorBoundary } from '@/components/common/chunk-error-boundary';
import { retryDynamicImport } from '@/lib/dynamic-with-retry';

const Sidebar = dynamic(
  () => retryDynamicImport(() => import('@/components/layout/sidebar').then((m) => m.Sidebar)),
  { ssr: false }
);
const DashboardView = dynamic(
  () => retryDynamicImport(() => import('@/components/dashboard/dashboard-view').then((m) => m.DashboardView)),
  { ssr: false, loading: () => <PageLoading fullScreen={false} /> }
);

const CasesView = dynamic(
  () => retryDynamicImport(() => import('@/components/cases/cases-view').then((m) => m.CasesView)),
  { ssr: false, loading: () => <PageLoading fullScreen={false} /> }
);
const ResearchView = dynamic(
  () => retryDynamicImport(() => import('@/components/research/research-view').then((m) => m.ResearchView)),
  { ssr: false, loading: () => <PageLoading fullScreen={false} /> }
);
const ResearcherProfileView = dynamic(
  () => retryDynamicImport(() => import('@/components/research/researcher-profile-view').then((m) => m.ResearcherProfileView)),
  { ssr: false, loading: () => <PageLoading fullScreen={false} /> }
);
const DonationsView = dynamic(
  () => retryDynamicImport(() => import('@/components/donations/donations-view').then((m) => m.DonationsView)),
  { ssr: false, loading: () => <PageLoading fullScreen={false} /> }
);
const AllocationView = dynamic(
  () => retryDynamicImport(() => import('@/components/allocation/allocation-view').then((m) => m.AllocationView)),
  { ssr: false, loading: () => <PageLoading fullScreen={false} /> }
);
const DonorPortalView = dynamic(
  () => retryDynamicImport(() => import('@/components/donor-portal/donor-portal-view').then((m) => m.DonorPortalView)),
  { ssr: false, loading: () => <PageLoading fullScreen={false} /> }
);
const ReportsView = dynamic(
  () => retryDynamicImport(() => import('@/components/reports/reports-view').then((m) => m.ReportsView)),
  { ssr: false, loading: () => <PageLoading fullScreen={false} /> }
);
const SettingsView = dynamic(
  () => retryDynamicImport(() => import('@/components/settings/settings-view').then((m) => m.SettingsView)),
  { ssr: false, loading: () => <PageLoading fullScreen={false} /> }
);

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
    selectedCaseId,
    editingCase,
    setEditingCase,
    isNewCaseModalOpen,
    setIsNewCaseModalOpen,
    isNewDonationModalOpen,
    setIsNewDonationModalOpen,
    isFieldSurveyModalOpen,
  } = useApp();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Strict Route Guard by role's allowed tabs
  const isSectionAllowed =
    currentSessionProfile?.allowedTabs.includes(activeSection);
  const effectiveSection = isSectionAllowed
    ? activeSection
    : currentSessionProfile?.defaultTab || 'dashboard';

  const isDonorPortal = effectiveSection === 'donor-portal';
  const prevSectionRef = useRef(effectiveSection);

  useEffect(() => {
    if (prevSectionRef.current !== effectiveSection) {
      prevSectionRef.current = effectiveSection;
      window.scrollTo({ top: 0, behavior: 'instant' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
  }, [effectiveSection]);

  // Silent background preloading of modal chunks in production only so dev server isn't saturated
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;

    const preloadModals = () => {
      void import('@/components/cases/case-details-modal');
      void import('@/components/cases/edit-case-modal');
      void import('@/components/cases/new-case-modal');
      void import('@/components/donations/new-donation-modal');
      void import('@/components/research/case-study-modal');
    };

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const idleId = window.requestIdleCallback(preloadModals, { timeout: 2000 });
      return () => window.cancelIdleCallback(idleId);
    }
    const timer = setTimeout(preloadModals, 600);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen bg-[var(--app-canvas)] flex flex-col text-slate-900 font-sans">
      {/* Floating slide-down connectivity banner */}
      <GlobalConnectivityBanner />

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
    <ChunkErrorBoundary>
      <AuthProvider>
        <AuthGate portal="admin">
          <AppProvider>
            <MainApp />
          </AppProvider>
        </AuthGate>
      </AuthProvider>
    </ChunkErrorBoundary>
  );
}
