import type { SurveyAttachmentItem } from '@/types';

export function toSingleAttachmentFiles(
  slotId: string,
  fileName?: string,
  meta?: SurveyAttachmentItem
): SurveyAttachmentItem[] {
  if (!fileName) return [];
  if (meta && meta.name === fileName) {
    return [{ ...meta, progress: meta.progress ?? 100, status: meta.status ?? 'completed' }];
  }
  return [
    {
      id: slotId,
      name: fileName,
      progress: 100,
      status: 'completed',
    },
  ];
}
