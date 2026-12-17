import { getRecordQueryBatchKind } from 'src/engine/api/common/common-query-runners/metrics/get-record-query-batch-kind.util';

describe('getRecordQueryBatchKind', () => {
  it.each<[number, string]>([
    [0, 'batch_0'],
    [1, 'batch_1'],
    [2, 'batch_2_10'],
    [10, 'batch_2_10'],
    [11, 'batch_11_100'],
    [100, 'batch_11_100'],
    [101, 'batch_101_plus'],
    [10000, 'batch_101_plus'],
  ])('groups %i records into %s', (size, kind) => {
    expect(getRecordQueryBatchKind(size)).toBe(kind);
  });
});
