'use client';

import React, { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { AuthProvider, useAuth } from '@/context/auth-context';
import { AppProvider, useApp } from '@/context/app-context';
import { LoginView } from '@/components/auth/login-view';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { DashboardView } from '@/components/dashboard/dashboard-view';
import { CasesView } from '@/components/cases/cases-view';
import { CaseReviewApprovalView } from '@/components/cases/case-review-approval-view';
import { ResearchView } from '@/components/research/research-view';
import { ResearcherProfileView } from '@/components/research/researcher-profile-view';
import { ResearcherGuideView } from '@/components/research/guide/researcher-guide-view';
import { DonationsView } from '@/components/donations/donations-view';
import { AllocationView } from '@/components/allocation/allocation-view';
import { FastTrackView } from '@/components/fast-track/fast-track-view';
import { DonorPortalView } from '@/components/donor-portal/donor-portal-view';
import { ReportsView } from '@/components/reports/reports-view';
import { SettingsView } from '@/components/settings/settings-view';
import { GlobalConnectivityBanner } from '@/components/common/global-connectivity-banner';
import { Footer } from '@/components/layout/footer';
import { MobileBottomNav } from '@/components/layout/mobile-bottom-nav';

const CaseDetailsModal = dynamic(
  () => import('@/components/cases/case-details-modal').then((m) => m.CaseDetailsModal)
);
const EditCaseModal = dynamic(
  () => import('@/components/cases/edit-case-modal').then((m) => m.EditCaseModal)
);
const NewCaseModal = dynamic(
  () => import('@/components/cases/new-case-modal').then((m) => m.NewCaseModal)
);
const NewDonationModal = dynamic(
  () => import('@/components/donations/new-donation-modal').then((m) => m.NewDonationModal)
);
const CaseStudyModal = dynamic(
  () => import('@/components/research/case-study-modal').then((m) => m.CaseStudyModal)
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

  // Silent background preloading of modal chunks after first paint so opening modals feels instant
  useEffect(() => {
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
        />

        {/* View Content Viewport (Admin Perspective) */}
        <main className="flex-1 px-3.5 pt-3.5 sm:px-4 sm:pt-4 lg:px-8 lg:pt-8 max-w-7xl w-full mx-auto pb-28 md:pb-6">
          {effectiveSection === 'dashboard' && <DashboardView />}
          {effectiveSection === 'research' && <ResearchView />}
          {effectiveSection === 'researcher-profile' && (
            <ResearcherProfileView />
          )}
          {effectiveSection === 'researcher-guide' && (
            <ResearcherGuideView />
          )}
          {effectiveSection === 'cases' && (
            <CasesView onOpenNewCase={() => setIsNewCaseModalOpen(true)} />
          )}
          {effectiveSection === 'cases-review' && <CaseReviewApprovalView />}
          {effectiveSection === 'donations' && (
            <DonationsView
              onOpenNewDonation={() => setIsNewDonationModalOpen(true)}
            />
          )}
          {effectiveSection === 'fast-track' && <FastTrackView />}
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

function AuthGate() {
  const { isAuthenticated, isAuthReady } = useAuth();

  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-[var(--app-canvas)] flex items-center justify-center">
        <div
          className="w-8 h-8 rounded-full border-2 border-[#005756]/20 border-t-[#005756] animate-spin"
          aria-label="جاري تهيئة الجلسة"
        />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginView />;
  }

  return (
    <AppProvider>
      <MainApp />
    </AppProvider>
  );
}

export default function Page() {
  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  );
}
