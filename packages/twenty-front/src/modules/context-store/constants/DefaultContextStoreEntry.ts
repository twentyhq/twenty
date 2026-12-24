import { type ContextStoreEntry } from '@/context-store/types/ContextStoreEntry';

export const DEFAULT_CONTEXT_STORE_ENTRY: ContextStoreEntry = {
  anyFieldFilterValue: '',
  currentNativePageKey: null,
  currentObjectMetadataItemId: undefined,
  currentPageType: null,
  currentViewId: undefined,
  currentViewType: null,
  filterGroups: [],
  filters: [],
  isSingleView: false,
  numberOfSelectedRecords: 0,
  recordIdsInSelectionOrder: [],
  recordShowParentView: undefined,
  targetedRecordsRule: {
    mode: 'selection',
    selectedRecordIds: [],
  },
};
