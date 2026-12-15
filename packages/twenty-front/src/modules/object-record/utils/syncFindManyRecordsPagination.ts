import { type Store } from 'jotai/vanilla/store';

import { type RecordGqlConnection } from '@/object-record/graphql/types/RecordGqlConnection';
import { cursorFamilyState } from '@/object-record/states/cursorFamilyState';
import { hasFetchedMoreRecordsFamilyState } from '@/object-record/states/hasFetchedMoreRecordsFamilyState';
import { hasNextPageFamilyState } from '@/object-record/states/hasNextPageFamilyState';

export const syncFindManyRecordsPagination = ({
  store,
  queryIdentifier,
  recordConnection,
  limit,
}: {
  store: Store;
  queryIdentifier: string;
  recordConnection: Pick<RecordGqlConnection, 'edges' | 'pageInfo'> | undefined;
  limit: number;
}) => {
  const pageInfo = recordConnection?.pageInfo;

  store.set(
    cursorFamilyState.atomFamily(queryIdentifier),
    pageInfo?.endCursor ?? '',
  );
  store.set(
    hasNextPageFamilyState.atomFamily(queryIdentifier),
    pageInfo?.hasNextPage ?? false,
  );

  const loadedRecordCount = recordConnection?.edges?.length ?? 0;

  if (loadedRecordCount <= limit) {
    store.set(
      hasFetchedMoreRecordsFamilyState.atomFamily(queryIdentifier),
      false,
    );
  }
};
