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
      }),
    ).toBe(120);
  });

  it.each([
    ['only the first page is loaded', buildRecordConnection(60), 60],
    ['nothing is loaded yet', undefined, 60],
    ['the query has no page size', buildRecordConnection(120), undefined],
  ])('returns nothing when %s', (_, recordConnection, firstPageRecordCount) => {
    expect(
      getLoadedRecordCountWhenPastFirstPage({
        recordConnection,
        firstPageRecordCount,
      }),
    ).toBeUndefined();
  });
});
