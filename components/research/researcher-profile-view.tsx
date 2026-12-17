'use client';

import React from 'react';
import { motion, MotionConfig, useReducedMotion } from 'motion/react';
import { FileText, Search, UserCheck, Users } from 'lucide-react';
import {
  ResearcherDeactivateModal,
  ResearcherFormModal,
} from '@/components/research/researcher-form-modal';
import { EmptyState } from '@/components/shared/empty-state';
import { useResearcherProfileData } from './profile/use-researcher-profile-data';
import { ResearcherControlsBar } from './profile/researcher-controls-bar';
import { ResearcherIdentityCard } from './profile/researcher-identity-card';
import { ResearcherCasesTab } from './profile/researcher-cases-tab';
import { ResearcherReportsTab } from './profile/researcher-reports-tab';

export function ResearcherProfileView() {
  const data = useResearcherProfileData();
  const prefersReducedMotion = useReducedMotion();
  const sectionTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.22, ease: 'easeOut' as const };

  const { currentResearcher } = data;
  if (!currentResearcher) {
    return (
      <>
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={sectionTransition}
          className="bg-white rounded-xl border border-slate-200/80 shadow-none"
        >
          <EmptyState
            icon={UserCheck}
            title="لا يوجد باحثون مسجلون حالياً"
            actionLabel={!data.isResearcherRole ? 'إضافة باحث جديد' : undefined}
            onAction={!data.isResearcherRole ? data.handleOpenAddModal : undefined}
          />
        </motion.div>

        <ResearcherFormModal
          isOpen={data.isFormModalOpen}
          onClose={() => {
            data.setIsFormModalOpen(false);
            data.setEditingResearcher(null);
          }}
          editingResearcher={data.editingResearcher}
          existingNames={data.allResearcherProfiles.map((r) => r.name)}
          onSubmit={data.handleFormSubmit}
          onViewCreatedResearcher={data.handleViewCreatedResearcher}
          mode={data.isResearcherRole ? 'self-profile' : 'admin'}
        />
      </>
    );
  }

  const isCurrentInactive = currentResearcher.status === 'inactive';

  return (
    <>
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={sectionTransition}
        className="flex flex-col gap-3 sm:gap-5 w-full min-w-0"
      >
        <ResearcherControlsBar
          isResearcherRole={data.isResearcherRole}
          currentResearcher={currentResearcher}
          allResearcherProfiles={data.allResearcherProfiles}
          filteredResearcherOptions={data.filteredResearcherOptions}
          cases={data.cases}
          statusFilter={data.statusFilter}
          activeResearchersCount={data.activeResearchersCount}
          inactiveResearchersCount={data.inactiveResearchersCount}
          onSelectResearcher={data.handleSelectResearcher}
          onChangeStatusFilter={data.setStatusFilter}
          onSelectFirstMatchingResearcher={data.setAdminSelectedResearcherId}
          onOpenAddModal={data.handleOpenAddModal}
        />

        <ResearcherIdentityCard
          currentResearcher={currentResearcher}
          isResearcherRole={data.isResearcherRole}
          isCurrentInactive={isCurrentInactive}
          coverageDistricts={data.coverageDistricts}
          totalVisitsCount={data.totalVisitsCount}
          researcherVisitsCount={data.researcherVisits.length}
          activeAssignedCasesCount={data.activeAssignedCases.length}
          needsRevisionCount={data.needsRevisionCases.length}
          firstVisitPendingCount={data.firstVisitPendingCases.length}
          overdueCount={data.overdueCases.length}
          updateIntervalDays={data.updateIntervalDays}
          onTimeCasesCount={data.onTimeCasesCount}
          commitmentRate={data.commitmentRate}
          onEdit={data.handleOpenEditModal}
          onReactivate={data.handleReactivate}
          onRequestDeactivate={() => data.setIsDeactivateModalOpen(true)}
        />

        <section className="bg-white rounded-xl border border-slate-200/80 shadow-none overflow-hidden">
          <div className="px-4 sm:px-6 border-b border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-3">
            <MotionConfig reducedMotion="user">
              <div
                role="tablist"
                aria-label="سجلات عمل الباحث"
                className="relative flex items-center gap-1 overflow-x-auto -mb-px"
              >
                {[
                  {
                    id: 'cases' as const,
                    label: 'الحالات المسندة',
                    count: data.assignedCases.length,
                    icon: Users,
                  },
                  {
                    id: 'reports' as const,
                    label: 'تقارير الزيارات والتوصيات',
                    count: data.unifiedFieldReports.length,
                    icon: FileText,
                  },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = data.activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => data.setActiveTab(tab.id)}
                      className={`relative min-h-[44px] py-2.5 px-3 text-xs font-semibold transition-colors duration-150 inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-inset ${
                        isActive ? 'text-[var(--brand-primary)]' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Icon
                        size={15}
                        className={
                          isActive
                            ? 'text-[var(--brand-primary)] shrink-0'
                            : 'text-slate-400 shrink-0'
                        }
                      />
                      <span>{tab.label}</span>
                      <span className="tabular-nums text-[11px] font-medium text-slate-400">
                        ({tab.count})
                      </span>
                      {isActive && (
                        <motion.span
                          layoutId="researcher-profile-tab-indicator"
                          aria-hidden="true"
                          transition={{
                            type: 'spring',
                            stiffness: 420,
                            damping: 36,
                            mass: 0.7,
                          }}
                          className="pointer-events-none absolute bottom-0 inset-x-0 h-[2px] bg-[var(--brand-primary)] rounded-full"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </MotionConfig>

            <div className="w-full md:w-72 pb-2.5 md:pb-0">
              <div className="relative">
                <Search
                  size={14}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={data.searchQuery}
                  onChange={(e) => data.setSearchQuery(e.target.value)}
                  placeholder={
                    data.activeTab === 'cases'
                      ? 'ابحث باسم الحالة، الكود، أو المنطقة...'
                      : 'ابحث في التقارير والتوصيات...'
                  }
                  aria-label="بحث في سجلات الباحث"
                  className="w-full h-9 pr-9 pl-3 bg-slate-50/70 focus:bg-white border border-slate-200/80 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 shadow-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:border-[var(--brand-primary)] transition-colors"
                />
              </div>
            </div>
          </div>

          {data.activeTab === 'cases' && (
            <ResearcherCasesTab
              assignedCases={data.assignedCases}
              filteredCases={data.filteredCases}
              overdueCount={data.overdueCases.length}
              needsRevisionCount={data.needsRevisionCases.length}
              firstVisitPendingCount={data.firstVisitPendingCases.length}
              caseFilter={data.caseFilter}
              resetKey={`${currentResearcher.id}|${data.caseFilter}|${data.searchQuery.trim()}`}
              prefersReducedMotion={prefersReducedMotion}
              sectionTransition={sectionTransition}
              isCaseOverdueLive={data.isCaseOverdueLive}
              onChangeCaseFilter={data.setCaseFilter}
              onResetFilters={() => {
                data.setSearchQuery('');
                data.setCaseFilter('all');
              }}
              onOpenNewCase={() => data.openNewCaseModal(currentResearcher.name)}
              onOpenFieldSurvey={data.openFieldSurvey}
              onSelectCaseId={data.setSelectedCaseId}
            />
          )}

          {data.activeTab === 'reports' && (
            <ResearcherReportsTab
              unifiedFieldReports={data.unifiedFieldReports}
              filteredReports={data.filteredReports}
              resetKey={`${currentResearcher.id}|${data.searchQuery.trim()}`}
              prefersReducedMotion={prefersReducedMotion}
              sectionTransition={sectionTransition}
              onClearSearch={() => data.setSearchQuery('')}
              onOpenNewCase={() => data.openNewCaseModal(currentResearcher.name)}
              onSelectCaseId={data.setSelectedCaseId}
            />
          )}
        </section>
      </motion.div>

      <ResearcherFormModal
        isOpen={data.isFormModalOpen}
        onClose={() => {
          data.setIsFormModalOpen(false);
          data.setEditingResearcher(null);
        }}
        editingResearcher={data.editingResearcher}
        existingNames={data.allResearcherProfiles.map((r) => r.name)}
        onSubmit={data.handleFormSubmit}
        onViewCreatedResearcher={data.handleViewCreatedResearcher}
        mode={data.isResearcherRole ? 'self-profile' : 'admin'}
      />

      <ResearcherDeactivateModal
        isOpen={data.isDeactivateModalOpen}
        researcher={currentResearcher}
        assignedCasesCount={data.assignedCases.length}
        visitsCount={data.totalVisitsCount}
        onClose={() => data.setIsDeactivateModalOpen(false)}
        onConfirm={data.handleConfirmDeactivate}
      />
    </>
  );
}
