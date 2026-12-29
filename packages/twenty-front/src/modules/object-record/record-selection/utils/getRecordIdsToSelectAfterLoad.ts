import { fastDeepEqual } from 'twenty-shared/utils';

// Same rule as the table: a group selects all its rows again when they change, a flat list only the rows that just loaded
export const getRecordIdsToSelectAfterLoad = ({
  previouslyLoadedRecordIds,
  loadedRecordIds,
  isRecordGroup,
}: {
  previouslyLoadedRecordIds: string[];
  loadedRecordIds: string[];
  isRecordGroup: boolean;
}) => {
  if (isRecordGroup) {
    return fastDeepEqual(previouslyLoadedRecordIds, loadedRecordIds)
      ? []
      : loadedRecordIds;
  }

  const previouslyLoadedRecordIdSet = new Set(previouslyLoadedRecordIds);

  return loadedRecordIds.filter(
    (recordId) => !previouslyLoadedRecordIdSet.has(recordId),
  );
};
