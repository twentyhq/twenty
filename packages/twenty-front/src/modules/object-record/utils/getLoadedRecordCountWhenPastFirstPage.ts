import { isDefined } from 'twenty-shared/utils';

type GetLoadedRecordCountWhenPastFirstPageArgs = {
  recordConnection: { edges?: readonly unknown[] } | undefined;
  firstPageRecordCount: number | undefined;
  hasFetchedMoreRecords: boolean;
};

export const getLoadedRecordCountWhenPastFirstPage = ({
  recordConnection,
  firstPageRecordCount,
  hasFetchedMoreRecords,
}: GetLoadedRecordCountWhenPastFirstPageArgs): number | undefined => {
  const loadedRecordCount = recordConnection?.edges?.length;

  if (
    !hasFetchedMoreRecords ||
    !isDefined(loadedRecordCount) ||
    !isDefined(firstPageRecordCount) ||
    loadedRecordCount <= firstPageRecordCount
  ) {
    return undefined;
  }

  return loadedRecordCount;
};
