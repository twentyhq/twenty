import {
  type ObjectRecordsOperationType,
  type RowLevelRecordsPermissions,
} from 'twenty-shared/types';

export type RowLevelRuleOperations = Pick<
  RowLevelRecordsPermissions,
  | 'canCreateRecords'
  | 'canReadRecords'
  | 'canUpdateRecords'
  | 'canSoftDeleteRecords'
  | 'canDestroyRecords'
>;

export const buildRowLevelRuleOperations = (
  isGranted: (operationType: ObjectRecordsOperationType) => boolean,
): RowLevelRuleOperations => ({
  canCreateRecords: isGranted('create'),
  canReadRecords: isGranted('read'),
  canUpdateRecords: isGranted('update'),
  canSoftDeleteRecords: isGranted('softDelete'),
  canDestroyRecords: isGranted('destroy'),
});
