const POSTGRES_UUID_GROUPS = /^[0-9a-f]{4}(?:-?[0-9a-f]{4}){7}$/;

export const normalizeRecordId = (recordId: string): string => {
  const lowerCaseId = recordId.toLowerCase();
  const unwrapped = lowerCaseId.replace(/^\{(.+)\}$/, '$1');

  if (!POSTGRES_UUID_GROUPS.test(unwrapped)) {
    return lowerCaseId;
  }

  return unwrapped
    .replace(/-/g, '')
    .replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
};
