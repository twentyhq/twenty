import { fastDeepEqual } from 'twenty-shared/utils';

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
