'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { AtSign, Lock, Users, Send, AlertCircle } from 'lucide-react';
import type { CaseNoteCategory } from '@/types';
import { useAuth } from '@/context/auth-context';
import { useApp } from '@/context/app-context';
import { useToast } from '@/context/toast-context';
import {
  ACTIVITY_CATEGORY_OPTIONS,
  buildMentionCandidates,
  type MentionCandidate,
} from './activity-helpers';

interface ActivityComposerProps {
  caseId: string;
}

export function ActivityComposer({ caseId }: ActivityComposerProps) {
  const { user } = useAuth();
  const { researcherProfiles, allSessionProfiles, addCaseNote } = useApp();
  const { toast } = useToast();

  const [content, setContent] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [category, setCategory] = useState<CaseNoteCategory>('followup');
  const [mentionOpen, setMentionOpen] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [mentionRange, setMentionRange] = useState<{ start: number; end: number } | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const mentionCandidates = useMemo(
    () => buildMentionCandidates(allSessionProfiles, researcherProfiles),
    [allSessionProfiles, researcherProfiles]
  );

  const filteredCandidates = useMemo(() => {
    const q = mentionQuery.trim().toLowerCase();
    if (!q) return mentionCandidates;
    return mentionCandidates.filter(
      (c) => c.name.toLowerCase().includes(q) || c.roleLabel.toLowerCase().includes(q)
    );
  }, [mentionCandidates, mentionQuery]);

  useEffect(() => {
    if (!mentionOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMentionOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [mentionOpen]);

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const nextVal = e.target.value;
    setContent(nextVal);
    const cursor = e.target.selectionStart ?? nextVal.length;
    const beforeCursor = nextVal.slice(0, cursor);
    const match = beforeCursor.match(/(?:^|\s)@([^\s@\n]*)$/);
    if (match) {
      setMentionQuery(match[1] || '');
      setMentionRange({ start: beforeCursor.lastIndexOf('@'), end: cursor });
      setMentionOpen(true);
    } else if (mentionRange) {
      setMentionOpen(false);
      setMentionRange(null);
      setMentionQuery('');
    }
  };

  const insertMention = (candidate: MentionCandidate) => {
    const el = textareaRef.current;
    const cursor = el?.selectionStart ?? content.length;
    const start = mentionRange ? mentionRange.start : cursor;
    const end = mentionRange ? mentionRange.end : cursor;
    const prefix = start > 0 && !/\s/.test(content[start - 1]) ? ' ' : '';
    const insertion = `${prefix}@${candidate.name} `;
    setContent(`${content.slice(0, start)}${insertion}${content.slice(end)}`);
    setMentionOpen(false);
    setMentionQuery('');
    setMentionRange(null);

    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const nextPos = start + insertion.length;
      el.setSelectionRange(nextPos, nextPos);
    });
  };

  const handleSubmit = () => {
    if (!content.trim()) return;
    addCaseNote({
      caseId,
      content: content.trim(),
      isPrivate,
      category,
      authorName: user.name,
      authorRole: user.title,
    });
    setContent('');
    setMentionOpen(false);
    setMentionQuery('');
    setMentionRange(null);
    toast.success(
      isPrivate ? 'تم حفظ الملاحظة الخاصة بك فقط' : 'تمت إضافة الملاحظة إلى سجل فريق العمل'
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape' && mentionOpen) {
      e.preventDefault();
      setMentionOpen(false);
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative bg-white rounded-xl border border-slate-200 transition-colors duration-150 focus-within:border-[var(--brand-primary)]"
    >
      <div className="p-3.5 sm:p-4">
        <textarea
          ref={textareaRef}
          value={content}
          onChange={handleContentChange}
          onKeyDown={handleKeyDown}
          rows={3}
          placeholder="اكتب ملاحظة متابعة أو مناقشة مع الفريق... اكتب @ للإشارة لزميل (Ctrl + Enter للحفظ)"
          className="w-full resize-y min-h-[82px] text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 bg-transparent focus:outline-hidden leading-relaxed"
        />
      </div>

      {mentionOpen && (
        <div
          role="listbox"
          aria-label="الإشارة إلى أحد أعضاء الفريق"
          className="mx-3.5 mb-3 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto divide-y divide-slate-100 z-20"
        >
          {filteredCandidates.length === 0 ? (
            <div className="px-3.5 py-2.5 text-xs text-slate-400">لا يوجد عضو مطابق للاسم</div>
          ) : (
            filteredCandidates.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => insertMention(c)}
                className="w-full px-3.5 py-2 text-right flex items-center justify-between gap-2 hover:bg-slate-50 transition-colors cursor-pointer text-xs"
              >
                <span className="font-semibold text-slate-800">{c.name}</span>
                <span className="text-[11px] text-slate-500 truncate">{c.roleLabel}</span>
              </button>
            ))
          )}
        </div>
      )}

      <div className="px-3.5 sm:px-4 py-2.5 bg-slate-50/80 border-t border-slate-200/80 rounded-b-xl flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div role="group" aria-label="تصنيف الملاحظة" className="flex flex-wrap items-center gap-1">
            {ACTIVITY_CATEGORY_OPTIONS.map((opt) => {
              const active = category === opt.value;
              const isUrgentOpt = opt.value === 'urgent';
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setCategory(opt.value)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer border ${
                    active
                      ? isUrgentOpt
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-white text-[var(--brand-primary)] border-[var(--brand-tint-border)]'
                      : 'bg-transparent text-slate-600 border-transparent hover:bg-slate-200/60'
                  }`}
                >
                  {isUrgentOpt && <AlertCircle size={11} className="shrink-0" />}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              setMentionQuery('');
              setMentionRange(null);
              setMentionOpen((prev) => !prev);
            }}
            className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            title="إشارة إلى زميل في الملاحظة"
          >
            <AtSign size={12} className="text-slate-400 shrink-0" />
            <span>إشارة لزميل</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/60">
          <div role="group" aria-label="نطاق الرؤية" className="inline-flex items-center bg-slate-200/70 p-0.5 rounded-lg">
            <button
              type="button"
              onClick={() => setIsPrivate(false)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap inline-flex items-center gap-1 cursor-pointer ${
                !isPrivate ? 'bg-white text-[var(--brand-primary)]' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users size={12} className="shrink-0" />
              <span>فريق العمل</span>
            </button>
            <button
              type="button"
              onClick={() => setIsPrivate(true)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap inline-flex items-center gap-1 cursor-pointer ${
                isPrivate ? 'bg-white text-slate-900' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Lock size={12} className="shrink-0" />
              <span>خاصة بي فقط</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={!content.trim()}
            className={`min-h-[36px] px-4 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              content.trim()
                ? 'bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white cursor-pointer'
                : 'bg-slate-200/80 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Send size={13} className="rotate-180 shrink-0" />
            <span>حفظ الملاحظة</span>
          </button>
        </div>
      </div>
    </div>
  );
}
