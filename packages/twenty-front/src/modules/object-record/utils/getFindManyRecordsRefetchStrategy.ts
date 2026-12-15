import { type WatchQueryFetchPolicy } from '@apollo/client';
import { isDefined } from 'twenty-shared/utils';

type FindManyRecordsRefetchStrategy =
  | { type: 'skip' }
  | { type: 'first-page' }
  | { type: 'loaded-pages'; recordCount: number };

export const getFindManyRecordsRefetchStrategy = ({
  fetchPolicy,
  loadedRecordCount,
  firstPageRecordCount,
  hasFetchedMoreRecords,
}: {
  fetchPolicy?: WatchQueryFetchPolicy;
  loadedRecordCount: number | undefined;
  firstPageRecordCount: number | undefined;
  hasFetchedMoreRecords: boolean;
}): FindManyRecordsRefetchStrategy => {
  if (fetchPolicy === 'standby') {
    return { type: 'skip' };
  }

  if (
    !hasFetchedMoreRecords ||
    !isDefined(loadedRecordCount) ||
    !isDefined(firstPageRecordCount) ||
    loadedRecordCount <= firstPageRecordCount
  ) {
    return { type: 'first-page' };
  }

  return { type: 'loaded-pages', recordCount: loadedRecordCount };
};
