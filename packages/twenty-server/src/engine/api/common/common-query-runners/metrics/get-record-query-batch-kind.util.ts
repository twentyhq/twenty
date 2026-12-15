export type RecordQueryBatchKind =
  | 'batch_0'
  | 'batch_1'
  | 'batch_2_10'
  | 'batch_11_100'
  | 'batch_101_plus';

export const getRecordQueryBatchKind = (size: number): RecordQueryBatchKind => {
  if (size === 0) {
    return 'batch_0';
  }

  if (size === 1) {
    return 'batch_1';
  }

  if (size <= 10) {
    return 'batch_2_10';
  }

  return size <= 100 ? 'batch_11_100' : 'batch_101_plus';
};
