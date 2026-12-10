export const getNewlyLoadedSelectableRecordIds = ({
  alreadyLoadedRecordIds,
  loadedRecordIds,
  selectableRecordIds,
}: {
  alreadyLoadedRecordIds: string[];
  loadedRecordIds: string[];
  selectableRecordIds: string[];
}) => {
  const alreadyLoadedRecordIdSet = new Set(alreadyLoadedRecordIds);
  const selectableRecordIdSet = new Set(selectableRecordIds);

  return loadedRecordIds.filter(
    (recordId) =>
      !alreadyLoadedRecordIdSet.has(recordId) &&
      selectableRecordIdSet.has(recordId),
  );
};
