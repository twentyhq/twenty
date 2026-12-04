import { type ContextStoreEntry } from '@/context-store/types/ContextStoreEntry';

export const DEFAULT_CONTEXT_STORE_ENTRY: ContextStoreEntry = {
  anyFieldFilterValue: '',
  currentCoreObjectName: null,
  currentObjectMetadataItemId: undefined,
  currentPageType: null,
  currentViewId: undefined,
  currentViewType: null,
  filterGroups: [],
  filters: [],
  numberOfSelectedRecords: 0,
  recordIdsInSelectionOrder: [],
  recordShowParentView: undefined,
  targetedRecordsRule: {
    mode: 'selection',
    selectedRecordIds: [],
  },
};
