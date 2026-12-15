import { getFindManyRecordsRefetchStrategy } from '@/object-record/utils/getFindManyRecordsRefetchStrategy';

describe('getFindManyRecordsRefetchStrategy', () => {
  it('skips standby queries even if they have loaded more pages', () => {
    expect(
      getFindManyRecordsRefetchStrategy({
        fetchPolicy: 'standby',
        loadedRecordCount: 120,
        firstPageRecordCount: 60,
        hasFetchedMoreRecords: true,
      }),
    ).toEqual({ type: 'skip' });
  });

  it('refreshes every loaded record after pagination', () => {
    expect(
      getFindManyRecordsRefetchStrategy({
        loadedRecordCount: 120,
        firstPageRecordCount: 60,
        hasFetchedMoreRecords: true,
      }),
    ).toEqual({ type: 'loaded-pages', recordCount: 120 });
  });

  it.each([
    ['only the first page is loaded', 60, 60, true],
    ['nothing is loaded yet', undefined, 60, true],
    ['the query has no page size', 120, undefined, true],
    ['new records grew the first page without pagination', 6, 1, false],
  ])(
    'refetches the first page when %s',
    (_, loadedRecordCount, firstPageRecordCount, hasFetchedMoreRecords) => {
      expect(
        getFindManyRecordsRefetchStrategy({
          loadedRecordCount,
          firstPageRecordCount,
          hasFetchedMoreRecords,
        }),
      ).toEqual({ type: 'first-page' });
    },
  );
});
