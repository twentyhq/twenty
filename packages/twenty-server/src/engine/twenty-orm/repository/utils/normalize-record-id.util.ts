// Postgres returns uuids in lowercase, whatever case the caller wrote them in
export const normalizeRecordId = (recordId: string): string =>
  recordId.toLowerCase();
