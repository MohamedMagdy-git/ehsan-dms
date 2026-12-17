'use client';

import React, { useState } from 'react';
import { MessageSquareText, Send } from 'lucide-react';
import type { CaseNote } from '@/types';

interface NotesTabProps {
  notes: CaseNote[];
  researcherName: string;
  onSendNote: (content: string) => void;
}

function isAdminRole(role?: string): boolean {
  const normalized = (role || '').trim();
  return (
    normalized.includes('مدير') ||
    normalized.includes('إدارة') ||
    normalized.includes('مشرف') ||
    normalized.includes('لجنة') ||
    normalized.includes('مالية')
  );
}

export function NotesTab({ notes, researcherName, onSendNote }: NotesTabProps) {
  const [draft, setDraft] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendNote(trimmed);
    setDraft('');
  };

  return (
    <div className="space-y-3">
      {/* Live Conversation Feed */}
      {notes.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200/70 p-6 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
          <MessageSquareText size={20} className="text-slate-400" aria-hidden="true" />
          <p className="font-semibold text-slate-700">لا توجد ملاحظات مسجلة بعد</p>
          <span>يمكنك إرسال ملاحظة أو رد لفريق المراجعة وسيظهر لديهم فوراً.</span>
        </div>
      ) : (
        <div className="space-y-2.5">
          {notes.map((note) => {
            const adminSender = isAdminRole(note.authorRole);
            const roleLabel = adminSender ? 'مدير المنظومة' : 'باحث ميداني';

            return (
              <article
                key={note.id}
                className="rounded-2xl bg-white border border-slate-200/70 p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className="text-xs font-bold text-slate-900 truncate">
                      {note.authorName || 'عضو الفريق'}
                    </span>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        adminSender
                          ? 'bg-[#005756]/10 text-[#005756]'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {roleLabel}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                    {note.createdAt}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {note.content}
                </p>
              </article>
            );
          })}
        </div>
      )}

      {/* Composer Box */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white border border-slate-200/70 p-3 space-y-2.5"
      >
        <label htmlFor="researcher-case-note-input" className="block text-xs font-semibold text-slate-700">
          إضافة ملاحظة باسم {researcherName}
        </label>
        <textarea
          id="researcher-case-note-input"
          rows={3}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="اكتب ملاحظة أو رداً لفريق المراجعة..."
          className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 resize-none focus:outline-none focus:bg-white focus:border-[#005756]/40 focus:ring-2 focus:ring-[#005756]/15"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!draft.trim()}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-[#005756] hover:bg-[#004746] disabled:opacity-45 disabled:pointer-events-none text-white text-xs font-bold transition-all active:scale-95 cursor-pointer"
          >
            <Send size={14} aria-hidden="true" />
            <span>إرسال الملاحظة</span>
          </button>
        </div>
      </form>
    </div>
  );
}
