export const buildRecordsWithDeletedFilter = (records: { id: string }[]) => ({
  id: { in: records.map(({ id }) => id) },
  or: [
    { deletedAt: { is: 'NULL' as const } },
    { deletedAt: { is: 'NOT_NULL' as const } },
  ],
});
