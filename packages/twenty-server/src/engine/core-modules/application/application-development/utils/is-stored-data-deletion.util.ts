import { type SyncAction } from 'twenty-shared/metadata';

export const isStoredDataDeletion = (
  action: SyncAction,
): action is Extract<SyncAction, { type: 'delete' }> =>
  action.type === 'delete' &&
  (action.metadataName === 'objectMetadata' ||
    action.metadataName === 'fieldMetadata');
