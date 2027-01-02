import { type RecordsPermissions } from 'twenty-shared/application';
import { type ObjectRecordsOperationType } from 'twenty-shared/types';

export const buildAllRecordsOperations = (
  isGranted: (operationType: ObjectRecordsOperationType) => boolean,
): RecordsPermissions => ({
  canCreateAllRecords: isGranted('create'),
  canReadAllRecords: isGranted('read'),
  canUpdateAllRecords: isGranted('update'),
  canSoftDeleteAllRecords: isGranted('softDelete'),
  canDestroyAllRecords: isGranted('destroy'),
});
