'use client';

import React, { useMemo } from 'react';
import type { CaseNote, FieldVisit } from '@/types';
import { useAuth } from '@/context/auth-context';
import { useApp } from '@/context/app-context';
import { useToast } from '@/context/toast-context';
import { ActivityComposer } from './activity/activity-composer';
import { FieldVisitsSummary } from './activity/field-visits-summary';
import { ActivityTimelineFeed } from './activity/activity-timeline-feed';

interface TabActivityProps {
  caseId: string;
  caseCode?: string;
  caseVisits: FieldVisit[];
  notes: CaseNote[];
}

export function TabActivity({ caseId, caseCode, caseVisits, notes }: TabActivityProps) {
  const { user } = useAuth();
  const { researcherProfiles, allSessionProfiles, deleteCaseNote } = useApp();
  const { toast } = useToast();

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

  return (
    <div className="space-y-5" dir="rtl">
      <ActivityComposer caseId={caseId} />
      <FieldVisitsSummary caseVisits={caseVisits} />
      <ActivityTimelineFeed
        notes={notes}
        caseCode={caseCode}
        currentUser={user}
        mentionNames={mentionNames}
        onDeleteNote={handleDeleteNote}
      />
    </div>
  );
}
