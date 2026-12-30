export const getRecordListRowElementId = ({
  recordListId,
  recordId,
}: {
  recordListId: string;
  recordId: string;
}) => `record-list-${recordListId}-row-${recordId}`;
