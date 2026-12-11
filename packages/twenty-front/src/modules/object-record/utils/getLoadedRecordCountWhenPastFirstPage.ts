import { isDefined } from 'twenty-shared/utils';

type GetLoadedRecordCountWhenPastFirstPageArgs = {
  recordConnection: { edges?: readonly unknown[] } | undefined;
  firstPageRecordCount: number | undefined;
};

export const getLoadedRecordCountWhenPastFirstPage = ({
  recordConnection,
  firstPageRecordCount,
}: GetLoadedRecordCountWhenPastFirstPageArgs): number | undefined => {
  const loadedRecordCount = recordConnection?.edges?.length;

  if (
    !isDefined(loadedRecordCount) ||
    !isDefined(firstPageRecordCount) ||
    loadedRecordCount <= firstPageRecordCount
  ) {
    return undefined;
  }

  return loadedRecordCount;
};
