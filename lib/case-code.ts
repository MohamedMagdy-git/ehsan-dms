export function formatCaseCode(code: string | undefined | null): string {
  const trimmed = (code ?? '').trim();
  if (!trimmed) return 'EHS-000';
  const legacyMatch = /^FC-\d{4}-0*(\d+)$/i.exec(trimmed);
  if (legacyMatch) {
    return `EHS-${legacyMatch[1].padStart(3, '0')}`;
  }
  return trimmed;
}

export function generateNextCaseCode(sequence: number): string {
  const numeric = Math.max(1, Math.floor(sequence));
  return `EHS-${100 + numeric}`;
}
