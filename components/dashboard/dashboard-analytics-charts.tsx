'use client';

import React from 'react';
import { MonthlySpendingChartCard } from '@/components/dashboard/monthly-spending-chart-card';
import { FieldResearchPerformanceCard } from '@/components/dashboard/field-research-performance-card';

export function DashboardAnalyticsCharts() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 items-stretch">
      <MonthlySpendingChartCard />
      <FieldResearchPerformanceCard />
    </div>
  );
}
