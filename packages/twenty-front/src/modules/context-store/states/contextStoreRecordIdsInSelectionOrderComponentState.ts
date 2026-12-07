import { createContextStoreComponentState } from '@/context-store/utils/createContextStoreComponentState';

// The targeted records rule lists selected records in view order; this keeps
// the order they were selected in.
export const contextStoreRecordIdsInSelectionOrderComponentState =
  createContextStoreComponentState({
    key: 'contextStoreRecordIdsInSelectionOrderComponentState',
    fieldName: 'recordIdsInSelectionOrder',
  });
