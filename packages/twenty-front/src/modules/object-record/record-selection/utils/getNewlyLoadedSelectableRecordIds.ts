export const getNewlyLoadedSelectableRecordIds = ({
  previousRecordIds,
  loadedRecordIds,
  selectableRecordIds,
}: {
  previousRecordIds: string[];
  loadedRecordIds: string[];
  selectableRecordIds: string[];
}) => {
  const previousRecordIdSet = new Set(previousRecordIds);
  const selectableRecordIdSet = new Set(selectableRecordIds);

  return loadedRecordIds.filter(
    (recordId) =>
      !previousRecordIdSet.has(recordId) && selectableRecordIdSet.has(recordId),
  );
};
