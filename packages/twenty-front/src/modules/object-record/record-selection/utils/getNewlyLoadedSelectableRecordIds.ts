export const getNewlyLoadedSelectableRecordIds = ({
  previouslyLoadedRecordIds,
  loadedRecordIds,
  selectableRecordIds,
}: {
  previouslyLoadedRecordIds: string[];
  loadedRecordIds: string[];
  selectableRecordIds: string[];
}) => {
  const previouslyLoadedRecordIdSet = new Set(previouslyLoadedRecordIds);
  const selectableRecordIdSet = new Set(selectableRecordIds);

  return loadedRecordIds.filter(
    (recordId) =>
      !previouslyLoadedRecordIdSet.has(recordId) &&
      selectableRecordIdSet.has(recordId),
  );
};
