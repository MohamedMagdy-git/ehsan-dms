'use client';

import React, { useState, useMemo } from 'react';
import type { CaseNote, FieldVisit } from '@/types';
import { useAuth } from '@/context/auth-context';
import { useApp } from '@/context/app-context';
import { useToast } from '@/context/toast-context';
import { MessageSquareText, MapPin, Users, Lock } from 'lucide-react';
import { ActivityComposer } from './activity/activity-composer';
import { FieldVisitsSummary } from './activity/field-visits-summary';
import { ActivityTimelineFeed } from './activity/activity-timeline-feed';

export interface TabActivityProps {
  caseId: string;
  caseCode?: string;
  assignedResearcherName?: string;
  assignedResearcherId?: string;
  caseVisits: FieldVisit[];
  notes: CaseNote[];
  initialSubTab?: 'notes' | 'visits';
}

export function TabActivity({
  caseId,
  caseCode,
  assignedResearcherName,
  assignedResearcherId,
  caseVisits,
  notes,
  initialSubTab = 'notes',
}: TabActivityProps) {
  const { user } = useAuth();
  const { researcherProfiles, allSessionProfiles, deleteCaseNote } = useApp();
  const { toast } = useToast();

  const [activeSubTab, setActiveSubTab] = useState<'notes' | 'visits'>(initialSubTab);
  const [prevInitialSubTab, setPrevInitialSubTab] = useState(initialSubTab);
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'team' | 'private'>('all');
  const [highlightedVisitId, setHighlightedVisitId] = useState<string | null>(null);

  if (prevInitialSubTab !== initialSubTab) {
    setPrevInitialSubTab(initialSubTab);
    setActiveSubTab(initialSubTab);
    setHighlightedVisitId(null);
  }

  const teamCount = useMemo(() => notes.filter((n) => !n.isPrivate).length, [notes]);
  const privateCount = useMemo(() => notes.filter((n) => n.isPrivate).length, [notes]);

  const mentionNames = useMemo(() => {
    const names = new Set<string>();
    (['admin', 'finance'] as const).forEach((roleKey) => {
      const name = allSessionProfiles[roleKey]?.name?.trim();
      if (name) names.add(name);
    });
    researcherProfiles.forEach((r) => {
      const name = r.name?.trim();
      if (name) names.add(name);
    });
    return Array.from(names);
  }, [allSessionProfiles, researcherProfiles]);

  const handleDeleteNote = (noteId: string) => {
    deleteCaseNote(noteId);
    toast.info('تم حذف الملاحظة من سجل المتابعة');
  };

  const handleOpenVisitReport = (visitId: string) => {
    setHighlightedVisitId(visitId);
    setActiveSubTab('visits');
  };

  return (
    <div className="flex flex-col h-full min-h-0 flex-1 overflow-hidden bg-white" dir="rtl">
      <div className="shrink-0 bg-white border-b border-slate-100 px-4 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div
          role="tablist"
          aria-label="تبويبات المتابعة والزيارات"
          className="inline-flex items-center bg-slate-100/90 p-0.5 rounded-xl border border-slate-200/60 w-full sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'notes'}
            onClick={() => setActiveSubTab('notes')}
            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              activeSubTab === 'notes'
                ? 'bg-white text-[#005756] shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MessageSquareText size={13} className="shrink-0" />
            <span>المناقشات والملاحظات</span>
            <span className="text-[11px] font-bold tabular-nums px-1.5 py-0.2 rounded bg-slate-100 text-[#005756]">
              {notes.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'visits'}
            onClick={() => {
              setHighlightedVisitId(null);
              setActiveSubTab('visits');
            }}
            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              activeSubTab === 'visits'
                ? 'bg-white text-[#005756] shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MapPin size={13} className="shrink-0" />
            <span>سجل الزيارات</span>
            <span className="text-[11px] font-bold tabular-nums px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
              {caseVisits.length}
            </span>
          </button>
        </div>

        {activeSubTab === 'notes' ? (
          <div
            role="tablist"
            aria-label="تصفية سجل المناقشة"
            className="inline-flex items-center bg-slate-100/80 p-0.5 rounded-lg text-[11px] tabular-nums self-start lg:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={visibilityFilter === 'all'}
              onClick={() => setVisibilityFilter('all')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                visibilityFilter === 'all' ? 'bg-white text-[#005756]' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              الكل ({notes.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={visibilityFilter === 'team'}
              onClick={() => setVisibilityFilter('team')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors inline-flex items-center gap-1 cursor-pointer ${
                visibilityFilter === 'team' ? 'bg-white text-[#005756]' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Users size={11} className="shrink-0" />
              <span>فريق العمل ({teamCount})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={visibilityFilter === 'private'}
              onClick={() => setVisibilityFilter('private')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors inline-flex items-center gap-1 cursor-pointer ${
                visibilityFilter === 'private' ? 'bg-white text-slate-900' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Lock size={11} className="shrink-0" />
              <span>خاصة بي ({privateCount})</span>
            </button>
          </div>
        ) : (
          caseCode && (
            <span className="text-[11px] text-slate-400 font-mono self-start lg:self-auto" dir="ltr">
              {caseCode}
            </span>
          )
        )}
      </div>

      {activeSubTab === 'notes' ? (
        <>
          <ActivityTimelineFeed
            notes={notes}
            caseVisits={caseVisits}
            visibilityFilter={visibilityFilter}
            currentUser={user}
            mentionNames={mentionNames}
            onDeleteNote={handleDeleteNote}
            onOpenVisitReport={handleOpenVisitReport}
          />

          <div className="shrink-0 bg-white border-t border-slate-100 p-3">
            <ActivityComposer
              caseId={caseId}
              assignedResearcherName={assignedResearcherName}
              assignedResearcherId={assignedResearcherId}
            />
          </div>
        </>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto p-4">
          <FieldVisitsSummary caseVisits={caseVisits} highlightedVisitId={highlightedVisitId} />
        </div>
      )}
    </div>
  );
}



