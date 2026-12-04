'use client';

import React from 'react';
import type { BeneficiaryCase } from '@/types';
import { UnifiedCaseSurvey } from '@/components/research/unified-case-survey';

interface EditCaseModalProps {
  caseItem: BeneficiaryCase | null;
  isOpen: boolean;
  onClose: () => void;
}

export function EditCaseModal({
  caseItem,
  isOpen,
  onClose,
}: EditCaseModalProps) {
  if (!isOpen || !caseItem) return null;

  return (
    <UnifiedCaseSurvey
      key={caseItem.id}
      mode="edit"
      isOpen={isOpen}
      targetCase={caseItem}
      onClose={onClose}
    />
  );
}
