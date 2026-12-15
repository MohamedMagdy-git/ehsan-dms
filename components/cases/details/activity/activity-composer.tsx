'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { AtSign, Lock, Users, ArrowUp, Tag, ChevronDown } from 'lucide-react';
import type { CaseNoteCategory } from '@/types';
import { useAuth } from '@/context/auth-context';
import { useApp } from '@/context/app-context';
import { useToast } from '@/context/toast-context';
import {
  ACTIVITY_CATEGORY_OPTIONS,
  buildAssignedResearcherMention,
  playSendSound,
  type MentionCandidate,
} from './activity-helpers';

interface ActivityComposerProps {
  caseId: string;
  assignedResearcherName?: string;
  assignedResearcherId?: string;
  onNoteSent?: () => void;
}

export function ActivityComposer({
  caseId,
  assignedResearcherName,
  assignedResearcherId,
  onNoteSent,
}: ActivityComposerProps) {
  const { user } = useAuth();
  const { researcherProfiles, addCaseNote } = useApp();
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
    () =>
      buildAssignedResearcherMention(
        assignedResearcherName,
        assignedResearcherId,
        researcherProfiles
      ),
    [assignedResearcherName, assignedResearcherId, researcherProfiles]
  );

  const hasAssignedResearcher = mentionCandidates.length > 0;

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

  const resetMention = () => {
    setMentionOpen(false);
    setMentionQuery('');
    setMentionRange(null);
  };

  const insertMention = (candidate: MentionCandidate) => {
    const el = textareaRef.current;
    const cursor = el?.selectionStart ?? content.length;
    const start = mentionRange ? mentionRange.start : cursor;
    const end = mentionRange ? mentionRange.end : cursor;
    const prefix = start > 0 && !/\s/.test(content[start - 1]) ? ' ' : '';
    const insertion = `${prefix}@${candidate.name} `;
    setContent(`${content.slice(0, start)}${insertion}${content.slice(end)}`);
    resetMention();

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
    resetMention();
    playSendSound();
    onNoteSent?.();
    toast.success(
      isPrivate ? 'تم حفظ الملاحظة الخاصة بك فقط' : 'تمت إضافة الملاحظة إلى مسار المناقشة'
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape' && mentionOpen) {
      e.preventDefault();
      setMentionOpen(false);
    } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative bg-white rounded-2xl border border-slate-200/90 shadow-xs focus-within:border-[#005756] focus-within:ring-2 focus-within:ring-[#005756]/10 transition-all duration-150"
    >
      {mentionOpen && (
        <div
          role="listbox"
          aria-label="الإشارة إلى الباحث المسؤول"
          className="absolute bottom-full right-0 left-0 mb-2 bg-white border border-slate-200 rounded-xl shadow-sm max-h-48 overflow-y-auto divide-y divide-slate-100 z-30"
        >
          {!hasAssignedResearcher ? (
            <div className="px-3.5 py-2.5 text-xs text-slate-500">
              لم يتم إسناد باحث لهذه الحالة بعد
            </div>
          ) : filteredCandidates.length === 0 ? (
            <div className="px-3.5 py-2.5 text-xs text-slate-400">
              لا يوجد تطابق مع الباحث المسؤول عن الحالة
            </div>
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

      <div className="px-3.5 pt-3 pb-1.5">
        <textarea
          ref={textareaRef}
          value={content}
          onChange={handleContentChange}
          onKeyDown={handleKeyDown}
          rows={2}
          placeholder="اكتب ملاحظة للباحث أو فريق المتابعة... (اضغط Ctrl + Enter للإرسال)"
          className="w-full resize-none min-h-[48px] max-h-[140px] text-xs sm:text-[13px] text-slate-800 placeholder:text-slate-400 bg-transparent border-0 focus:outline-hidden leading-relaxed"
        />
      </div>

      <div className="px-3 pb-2.5 pt-1.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={!hasAssignedResearcher}
            onClick={() => {
              if (!hasAssignedResearcher) return;
              setMentionQuery('');
              setMentionRange(null);
              setMentionOpen((prev) => !prev);
            }}
            className={`w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 transition-colors ${
              hasAssignedResearcher
                ? 'text-slate-500 hover:text-[#005756] hover:bg-slate-100 cursor-pointer'
                : 'text-slate-300 cursor-not-allowed'
            }`}
            title={
              hasAssignedResearcher
                ? 'إشارة للباحث المسؤول (@)'
                : 'لم يتم إسناد باحث لهذه الحالة بعد'
            }
            aria-label={
              hasAssignedResearcher
                ? 'إشارة للباحث المسؤول'
                : 'لم يتم إسناد باحث لهذه الحالة بعد'
            }
          >
            <AtSign size={14} />
          </button>

          <div className="relative inline-flex items-center">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CaseNoteCategory)}
              aria-label="تصنيف الملاحظة"
              className={`h-7 pl-5 pr-6 text-[11px] font-medium rounded-lg border transition-colors cursor-pointer appearance-none focus:outline-hidden focus:ring-1 focus:ring-[#005756]/20 ${
                category === 'urgent'
                  ? 'bg-rose-50 text-rose-700 border-rose-200/80'
                  : 'bg-slate-50 text-slate-600 border-slate-200/70 hover:bg-slate-100/80'
              }`}
            >
              {ACTIVITY_CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <Tag size={11} className="absolute right-2 text-slate-400 pointer-events-none shrink-0" />
            <ChevronDown size={11} className="absolute left-1.5 text-slate-400 pointer-events-none shrink-0" />
          </div>

          <button
            type="button"
            onClick={() => setIsPrivate((prev) => !prev)}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-medium border transition-colors inline-flex items-center gap-1 cursor-pointer ${
              isPrivate
                ? 'bg-amber-50/80 text-amber-800 border-amber-200/70'
                : 'bg-slate-50 text-slate-600 border-slate-200/70 hover:bg-slate-100/80'
            }`}
            title="تبديل الخصوصية بين فريق العمل أو ملاحظة خاصة بك"
          >
            {isPrivate ? <Lock size={11} className="shrink-0" /> : <Users size={11} className="shrink-0" />}
            <span>{isPrivate ? 'خاصة بي' : 'فريق العمل'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={!content.trim()}
          aria-label="إرسال الملاحظة"
          title="إرسال الملاحظة (Ctrl + Enter)"
          className={`w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 transition-all duration-150 ${
            content.trim()
              ? 'bg-[#005756] hover:bg-[#004746] text-white shadow-xs cursor-pointer'
              : 'bg-slate-100 text-slate-300 cursor-not-allowed'
          }`}
        >
          <ArrowUp size={15} className="text-current" />
        </button>
      </div>
    </div>
  );
}


