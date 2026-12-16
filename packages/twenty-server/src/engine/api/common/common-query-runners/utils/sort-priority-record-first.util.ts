export const sortPriorityRecordFirst = <TRecord extends { recordId: string }>({
  records,
  priorityRecordId,
}: {
  records: TRecord[];
  priorityRecordId: string;
}): TRecord[] => [
  ...records.filter((record) => record.recordId === priorityRecordId),
  ...records.filter((record) => record.recordId !== priorityRecordId),
];
