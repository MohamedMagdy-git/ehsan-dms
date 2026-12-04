import React, { useCallback } from 'react';
import { AppUserRole, CaseNote, CaseNoteCategory } from '@/types';
import { ROLE_PROFILES } from '@/context/app-context.helpers';

interface UseCaseNotesActionsParams {
  setCaseNotes: React.Dispatch<React.SetStateAction<CaseNote[]>>;
  currentUserRole: AppUserRole;
  authUser: {
    id: string;
    name: string;
    title?: string;
  };
  addAuditLog: (action: string, details: string) => void;
}

export function useCaseNotesActions({
  setCaseNotes,
  currentUserRole,
  authUser,
  addAuditLog,
}: UseCaseNotesActionsParams) {
  const addCaseNote = useCallback(
    (noteData: {
      caseId: string;
      content: string;
      isPrivate: boolean;
      category?: CaseNoteCategory;
      authorName?: string;
      authorRole?: string;
    }) => {
      const now = new Date();
      const dateFormatted = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        hour12: true,
      }).format(now);

      const profile = ROLE_PROFILES[currentUserRole];
      const newNote: CaseNote = {
        id: `note-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        caseId: noteData.caseId,
        authorName: noteData.authorName || authUser.name || profile?.name || 'مستخدم النظام',
        authorRole:
          noteData.authorRole ||
          authUser.title ||
          profile?.title ||
          profile?.badgeLabel ||
          'عضو الفريق',
        authorId: currentUserRole,
        authorUserId: authUser.id,
        isPrivate: noteData.isPrivate,
        content: noteData.content.trim(),
        createdAt: dateFormatted,
        timestamp: Date.now(),
        category: noteData.category || 'general',
      };

      setCaseNotes((prev) => [newNote, ...prev]);

      addAuditLog(
        'إضافة ملاحظة على حالة',
        `تم تسجيل ملاحظة (${noteData.isPrivate ? 'خاصة بي فقط' : 'لفريق العمل'}) للحالة (${noteData.caseId})`
      );

      return newNote;
    },
    [currentUserRole, authUser.id, authUser.name, authUser.title, setCaseNotes, addAuditLog]
  );

  const deleteCaseNote = useCallback(
    (noteId: string) => {
      setCaseNotes((prev) => prev.filter((n) => n.id !== noteId));
      addAuditLog('حذف ملاحظة حالة', `تم حذف الملاحظة رقم (${noteId})`);
    },
    [setCaseNotes, addAuditLog]
  );

  return { addCaseNote, deleteCaseNote };
}
