import { createStore } from 'jotai';

import { hasFetchedMoreRecordsFamilyState } from '@/object-record/states/hasFetchedMoreRecordsFamilyState';
import { syncFindManyRecordsPagination } from '@/object-record/utils/syncFindManyRecordsPagination';

describe('syncFindManyRecordsPagination', () => {
  it('forgets earlier pages after a reload even if new records grow the first page', () => {
    const store = createStore();
    const queryIdentifier = 'people';
    const hasFetchedMoreRecords =
      hasFetchedMoreRecordsFamilyState.atomFamily(queryIdentifier);

    const syncRecords = (ids: string[]) =>
      syncFindManyRecordsPagination({
        store,
        queryIdentifier,
        limit: 2,
        recordConnection: {
          edges: ids.map((id) => ({
            __typename: 'PersonEdge',
            cursor: id,
            node: { __typename: 'Person', id },
          })),
        },
      });

    store.set(hasFetchedMoreRecords, true);
    syncRecords(['1', '2', '3', '4']);
    expect(store.get(hasFetchedMoreRecords)).toBe(true);

    syncRecords(['1', '2']);
    syncRecords(['new', '1', '2']);
    expect(store.get(hasFetchedMoreRecords)).toBe(false);
  });
});
