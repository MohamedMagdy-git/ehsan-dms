'use client';

import React from 'react';
import type { BeneficiaryCase } from '@/types';
import { ReviewCaseCard } from './review-case-card';

interface ReviewCardsListProps {
  cases: BeneficiaryCase[];
  hiddenOnDesktop: boolean;
  onInspect: (c: BeneficiaryCase, action: 'none' | 'return' | 'approve') => void;
}

export function ReviewCardsList({
  cases,
  hiddenOnDesktop,
  onInspect,
}: ReviewCardsListProps) {
  return (
    <div
      className={`grid-cols-1 lg:grid-cols-2 gap-4 items-stretch ${
        hiddenOnDesktop ? 'grid lg:hidden' : 'grid'
      }`}
    >
      {cases.map((c) => (
        <ReviewCaseCard key={c.id} caseItem={c} onInspect={onInspect} />
      ))}
    </div>
  );
}
