export const normalizeRecordLabel = (label: string): string =>
  label.replace(/\s+/g, ' ').trim().toLowerCase();
