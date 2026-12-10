export const getLoadedRecordIdsToSelectUnderSelectAll = ({
  recordIdsSelectedBySelectAll,
  loadedRecordIds,
  selectableRecordIds,
}: {
  recordIdsSelectedBySelectAll: string[];
  loadedRecordIds: string[];
  selectableRecordIds: string[];
}) => {
  const recordIdSelectedBySelectAllSet = new Set(recordIdsSelectedBySelectAll);
  const selectableRecordIdSet = new Set(selectableRecordIds);

  return loadedRecordIds.filter(
    (recordId) =>
      !recordIdSelectedBySelectAllSet.has(recordId) &&
      selectableRecordIdSet.has(recordId),
  );
};
