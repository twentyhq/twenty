import { getLoadedRecordCountWhenPastFirstPage } from '@/object-record/utils/getLoadedRecordCountWhenPastFirstPage';

const buildRecordConnection = (recordCount: number) => ({
  edges: Array.from({ length: recordCount }, (_, index) => ({ index })),
});

describe('getLoadedRecordCountWhenPastFirstPage', () => {
  it('returns the loaded record count once later pages are loaded', () => {
    expect(
      getLoadedRecordCountWhenPastFirstPage({
        recordConnection: buildRecordConnection(120),
        firstPageRecordCount: 60,
        hasFetchedMoreRecords: true,
      }),
    ).toBe(120);
  });

  it.each([
    ['only the first page is loaded', buildRecordConnection(60), 60, true],
    ['nothing is loaded yet', undefined, 60, true],
    ['the query has no page size', buildRecordConnection(120), undefined, true],
    [
      'created records grew a query that never fetched more',
      buildRecordConnection(6),
      1,
      false,
    ],
  ])(
    'returns nothing when %s',
    (_, recordConnection, firstPageRecordCount, hasFetchedMoreRecords) => {
      expect(
        getLoadedRecordCountWhenPastFirstPage({
          recordConnection,
          firstPageRecordCount,
          hasFetchedMoreRecords,
        }),
      ).toBeUndefined();
    },
  );
});
