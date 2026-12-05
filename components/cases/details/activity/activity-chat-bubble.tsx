'use client';

import React, { useState } from 'react';
import { Lock, Trash2 } from 'lucide-react';
import type { AuthUser, CaseNote } from '@/types';
import {
  ACTIVITY_CATEGORY_HASHTAGS,
  formatFullNoteTooltip,
  formatRelativeNoteTime,
  renderNoteWithMentions,
} from './activity-helpers';

interface ActivityChatBubbleProps {
  note: CaseNote;
  currentUser: AuthUser;
  mentionNames: string[];
  onDeleteNote: (noteId: string) => void;
}

export function ActivityChatBubble({
  note,
  currentUser,
  mentionNames,
  onDeleteNote,
}: ActivityChatBubbleProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const isAuthor = note.authorUserId
    ? note.authorUserId === currentUser.id
    : note.authorName === currentUser.name;
  const canDelete = isAuthor || currentUser.role === 'admin';
  const isUrgent = note.category === 'urgent' || note.category === 'warning';
  const categoryHashtag =
    ACTIVITY_CATEGORY_HASHTAGS[note.category || 'general'] || '#ملاحظة_عامة';
  const relativeTime = formatRelativeNoteTime(note);
  const fullTimestamp = formatFullNoteTooltip(note);

  return (
    <div className="group flex items-start gap-2.5 animate-in fade-in slide-in-from-bottom-2 duration-200">
      <div
        aria-hidden="true"
        className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5 ${
          isAuthor
            ? 'bg-[#005756]/12 text-[#005756]'
            : isUrgent
              ? 'bg-rose-50 text-rose-700'
              : 'bg-slate-200/70 text-slate-600'
        }`}
      >
        {note.authorName?.trim().charAt(0) || 'م'}
      </div>

      <div className="flex flex-col gap-1 flex-1 min-w-0 items-start">
        <div className="flex items-center justify-between gap-2 w-full min-h-[20px]">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] min-w-0">
            <span className="font-semibold text-xs text-slate-800">{note.authorName}</span>
            {isAuthor && <span className="text-slate-400">(أنت)</span>}
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span
              title={fullTimestamp}
              className="text-slate-400 tabular-nums cursor-default"
            >
              {relativeTime}
            </span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="font-mono text-[10.5px] text-slate-400 shrink-0">
              {categoryHashtag}
            </span>
            {note.isPrivate && (
              <span
                title="ملاحظة خاصة بك فقط"
                className="inline-flex items-center text-amber-700/80"
              >
                <Lock size={10} className="shrink-0" />
              </span>
            )}
          </div>

          {canDelete && (
            <div
              className={`shrink-0 transition-opacity duration-150 ${
                confirmingDelete
                  ? 'opacity-100'
                  : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
              }`}
            >
              {confirmingDelete ? (
                <div className="flex items-center gap-1 bg-white border border-slate-200 px-1.5 py-0.5 rounded-lg text-[10px] shadow-2xs">
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteNote(note.id);
                      setConfirmingDelete(false);
                    }}
                    className="px-1.5 py-0.5 bg-rose-600 text-white rounded font-semibold hover:bg-rose-700 cursor-pointer"
                  >
                    حذف
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="px-1 py-0.5 text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-slate-100 transition-colors cursor-pointer"
                  title="حذف الملاحظة"
                  aria-label="حذف الملاحظة"
                >
                  <Trash2 size={12} />
                </button>
              )}
            </div>
          )}
        </div>

        <div
          className={`text-xs px-3.5 py-2.5 rounded-2xl rounded-tr-none max-w-[85%] leading-relaxed whitespace-pre-wrap break-words ${
            note.isPrivate
              ? 'bg-amber-50/80 text-slate-800'
              : isAuthor
                ? 'bg-[#005756]/[0.08] text-slate-800'
                : 'bg-slate-100/80 text-slate-800'
          }`}
        >
          {renderNoteWithMentions(note.content, mentionNames)}
        </div>
      </div>
    </div>
  );
}

