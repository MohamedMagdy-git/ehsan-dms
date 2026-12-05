'use client';

import React, { useMemo, useRef, useEffect } from 'react';
import { MessageSquareText, MapPin } from 'lucide-react';
import type { AuthUser, CaseNote, FieldVisit } from '@/types';
import { buildActivityStream } from './activity-helpers';
import { ActivityChatBubble } from './activity-chat-bubble';

interface ActivityTimelineFeedProps {
  notes: CaseNote[];
  caseVisits: FieldVisit[];
  visibilityFilter: 'all' | 'team' | 'private';
  currentUser: AuthUser;
  mentionNames: string[];
  onDeleteNote: (noteId: string) => void;
  onOpenVisitReport: (visitId: string) => void;
}

export function ActivityTimelineFeed({
  notes,
  caseVisits,
  visibilityFilter,
  currentUser,
  mentionNames,
  onDeleteNote,
  onOpenVisitReport,
}: ActivityTimelineFeedProps) {
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const prevNotesCountRef = useRef(notes.length);

  const visibleNotes = useMemo(() => {
    return notes.filter((n) => {
      if (visibilityFilter === 'team') return !n.isPrivate;
      if (visibilityFilter === 'private') return n.isPrivate;
      return true;
    });
  }, [notes, visibilityFilter]);

  const streamItems = useMemo(
    () => buildActivityStream(visibleNotes, caseVisits, visibilityFilter === 'all'),
    [visibleNotes, caseVisits, visibilityFilter]
  );

  useEffect(() => {
    if (notes.length > prevNotesCountRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    prevNotesCountRef.current = notes.length;
  }, [notes.length]);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-4">
      {streamItems.length === 0 ? (
        <div className="py-10 px-4 text-center bg-slate-50/50 rounded-2xl">
          <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2">
            <MessageSquareText size={18} />
          </div>
          <p className="text-xs sm:text-sm font-semibold text-slate-700">
            لا توجد رسائل أو ملاحظات في هذا العرض حتى الآن
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            اكتب أول ملاحظة أو إشارة للزملاء من الشريط بالأسفل لبدء المتابعة.
          </p>
        </div>
      ) : (
        streamItems.map((item) => {
          if (item.kind === 'visit') {
            const { visit } = item;
            return (
              <div key={item.id} className="flex items-center gap-3 py-1.5">
                <span className="h-px flex-1 bg-slate-200/70" aria-hidden="true" />
                <div className="inline-flex flex-wrap items-center justify-center gap-1.5 text-[11px] text-slate-400 px-2 text-center">
                  <MapPin size={12} className="text-slate-400 shrink-0" />
                  <span>زيارة ميدانية</span>
                  <span className="font-medium text-slate-600">{visit.researcherName}</span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="tabular-nums">{visit.visitDate}</span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => onOpenVisitReport(visit.id)}
                    className="text-[#005756] hover:underline font-medium cursor-pointer"
                  >
                    عرض التقرير والمرفقات
                  </button>
                </div>
                <span className="h-px flex-1 bg-slate-200/70" aria-hidden="true" />
              </div>
            );
          }

          return (
            <ActivityChatBubble
              key={item.id}
              note={item.note}
              currentUser={currentUser}
              mentionNames={mentionNames}
              onDeleteNote={onDeleteNote}
            />
          );
        })
      )}
      <div ref={messagesEndRef} className="h-2 shrink-0" aria-hidden="true" />
    </div>
  );
}



