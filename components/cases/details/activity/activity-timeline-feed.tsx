'use client';

import React, { useState, useMemo } from 'react';
import { Lock, Users, Trash2, AlertCircle, MessageSquareText } from 'lucide-react';
import type { AuthUser, CaseNote } from '@/types';
import { ACTIVITY_CATEGORY_LABELS, renderNoteWithMentions } from './activity-helpers';

interface ActivityTimelineFeedProps {
  notes: CaseNote[];
  caseCode?: string;
  currentUser: AuthUser;
  mentionNames: string[];
  onDeleteNote: (noteId: string) => void;
}

export function ActivityTimelineFeed({
  notes,
  caseCode,
  currentUser,
  mentionNames,
  onDeleteNote,
}: ActivityTimelineFeedProps) {
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'team' | 'private'>('all');
  const [deletingNoteId, setDeletingNoteId] = useState<string | null>(null);

  const visibleNotes = useMemo(() => {
    return notes.filter((n) => {
      if (visibilityFilter === 'team') return !n.isPrivate;
      if (visibilityFilter === 'private') return n.isPrivate;
      return true;
    });
  }, [notes, visibilityFilter]);

  const teamCount = useMemo(() => notes.filter((n) => !n.isPrivate).length, [notes]);
  const privateCount = useMemo(() => notes.filter((n) => n.isPrivate).length, [notes]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-slate-200/80">
        <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
          <h3 className="text-xs sm:text-sm font-bold text-slate-900">سجل المناقشة والمتابعة</h3>
          <span aria-hidden="true">·</span>
          <span className="font-semibold text-slate-600">{notes.length}</span>
          {caseCode && (
            <>
              <span className="hidden sm:inline" aria-hidden="true">·</span>
              <span className="hidden sm:inline text-[11px] text-slate-400">{caseCode}</span>
            </>
          )}
        </div>

        <div
          role="tablist"
          aria-label="تصفية سجل المناقشة"
          className="inline-flex items-center bg-slate-100 p-1 rounded-lg text-[11px] tabular-nums self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={visibilityFilter === 'all'}
            onClick={() => setVisibilityFilter('all')}
            className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
              visibilityFilter === 'all' ? 'bg-white text-[var(--brand-primary)]' : 'text-slate-600 hover:text-slate-900'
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
              visibilityFilter === 'team' ? 'bg-white text-[var(--brand-primary)]' : 'text-slate-600 hover:text-slate-900'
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
              visibilityFilter === 'private' ? 'bg-white text-[var(--brand-primary)]' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Lock size={11} className="shrink-0" />
            <span>خاصة بي فقط ({privateCount})</span>
          </button>
        </div>
      </div>

      {visibleNotes.length === 0 ? (
        <div className="py-10 px-4 text-center bg-slate-50/70 rounded-xl border border-slate-200/80">
          <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2">
            <MessageSquareText size={18} />
          </div>
          <p className="text-xs sm:text-sm font-bold text-slate-700">
            لا توجد ملاحظات في هذا العرض حتى الآن
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            اكتب ملاحظة جديدة أو قرار متابعة من الصندوق أعلاه ليظهر في المسار الزمني.
          </p>
        </div>
      ) : (
        <div className="relative space-y-5 before:absolute before:top-4 before:bottom-4 before:right-4 before:w-px before:bg-slate-200">
          {visibleNotes.map((note) => {
            const isAuthor = note.authorUserId
              ? note.authorUserId === currentUser.id
              : note.authorName === currentUser.name;
            const canDelete = isAuthor || currentUser.role === 'admin';
            const isUrgent = note.category === 'urgent' || note.category === 'warning';
            const categoryLabel = ACTIVITY_CATEGORY_LABELS[note.category || 'general'] || 'ملاحظة عامة';

            return (
              <div key={note.id} className="relative flex items-start gap-3">
                <div
                  aria-hidden="true"
                  className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 border ${
                    isUrgent ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {note.authorName?.trim().charAt(0) || 'م'}
                </div>

                <div className="flex-1 min-w-0 bg-white border border-slate-200 rounded-xl p-3.5 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
                        <span className="font-bold text-slate-900">{note.authorName}</span>
                        {note.authorRole && (
                          <>
                            <span className="text-slate-300" aria-hidden="true">·</span>
                            <span className="text-[11px] text-slate-500">{note.authorRole}</span>
                          </>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-500 tabular-nums">
                        <span className={`font-semibold inline-flex items-center gap-1 ${isUrgent ? 'text-rose-700' : 'text-slate-600'}`}>
                          {isUrgent && <AlertCircle size={11} className="shrink-0" />}
                          <span>{categoryLabel}</span>
                        </span>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        {note.isPrivate ? (
                          <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                            <Lock size={10} className="shrink-0" />
                            <span>خاصة بي فقط</span>
                          </span>
                        ) : (
                          <span className="text-[var(--brand-primary)] font-medium">فريق العمل</span>
                        )}
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="text-slate-400">{note.createdAt}</span>
                      </div>
                    </div>

                    {canDelete && (
                      <div className="shrink-0">
                        {deletingNoteId === note.id ? (
                          <div className="flex items-center gap-1 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded-md text-[10px]">
                            <span className="text-slate-700 font-semibold">حذف؟</span>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteNote(note.id);
                                setDeletingNoteId(null);
                              }}
                              className="px-1.5 py-0.5 bg-rose-600 text-white rounded font-bold hover:bg-rose-700 cursor-pointer"
                            >
                              نعم
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingNoteId(null)}
                              className="px-1.5 py-0.5 text-slate-600 hover:text-slate-900 font-semibold cursor-pointer"
                            >
                              لا
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeletingNoteId(note.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 transition-colors cursor-pointer"
                            title="حذف الملاحظة"
                            aria-label="حذف الملاحظة"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-wrap break-words pt-2 border-t border-slate-100">
                    {renderNoteWithMentions(note.content, mentionNames)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
