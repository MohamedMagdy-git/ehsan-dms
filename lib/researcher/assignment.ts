import { Case, CaseStatus, PriorityLevel } from '@/types/field-case';

export type FollowUpFilter = 'needs_action' | 'critical' | 'all' | null;

export function isAdminAssignedDraft(item: Case): boolean {
  return item.status === CaseStatus.Draft && item.createdBy === 'admin';
}

export function isAdminActionCase(item: Case): boolean {
  return (
    isAdminAssignedDraft(item) ||
    item.status === CaseStatus.NeedsCompletion ||
    item.status === CaseStatus.UpdateRequired
  );
}

export function isUnreadAdminAlert(item: Case): boolean {
  return isAdminActionCase(item) && item.isUnreadAssignment === true;
}

export function isCriticalPriority(priority: PriorityLevel): boolean {
  return priority >= 4;
}

export function getFollowUpUrgencyWeight(item: Case): number {
  const adminAssignmentScore = isAdminAssignedDraft(item) ? 100 : 0;
  const statusScore =
    item.status === CaseStatus.NeedsCompletion || item.status === CaseStatus.UpdateRequired ? 10 : 0;
  return adminAssignmentScore + statusScore + item.form.assessment.priority;
}

function formatCaseCountPhrase(count: number, accusative = false): string {
  if (count === 1) return 'حالة واحدة';
  if (count === 2) return accusative ? 'حالتين' : 'حالتان';
  if (count >= 3 && count <= 10) return `${count} حالات`;
  return `${count} حالة`;
}

export function getResponsibilityInsight(
  activeFilter: FollowUpFilter,
  adminAssignedCount: number,
  needsActionCount: number,
  activeCount: number
): string {
  if (activeCount <= 0) {
    return 'لا توجد حالات مسندة لك حالياً';
  }
  if (activeFilter === 'needs_action') {
    if (adminAssignedCount > 0) {
      return 'مسندة إليك: استيفاء التكليفات الإدارية الجديدة والملاحظات المطلوبة';
    }
    return 'مسندة إليك: استيفاء المستندات أو الملاحظات المطلوبة';
  }
  if (activeFilter === 'critical') {
    return 'لدى الإدارة: الحالات الحرجة قيد الفحص والاعتماد المالي لدى المشرف';
  }
  if (activeFilter === 'all') {
    return `إجمالي الحالات المسندة إليك: ${formatCaseCountPhrase(activeCount)} في سجلك الميداني`;
  }
  if (adminAssignedCount === 1) {
    return 'لديك تكليف ميداني جديد مسند من الإدارة · استكمال بيانات حالة واحدة';
  }
  if (adminAssignedCount > 1) {
    return `لديك ${formatCaseCountPhrase(adminAssignedCount)} كتكليف ميداني جديد مسند من الإدارة · استكمال بيانات ${formatCaseCountPhrase(needsActionCount, true)}`;
  }
  if (needsActionCount > 0) {
    return `مطلوب تدخلك: استكمال بيانات ${formatCaseCountPhrase(needsActionCount, true)} · باقي الحالات مرفوعة لمراجعة الإدارة`;
  }
  return 'عملك الميداني مستوفى · الحالات الحالية بانتظار اعتماد الإدارة';
}
