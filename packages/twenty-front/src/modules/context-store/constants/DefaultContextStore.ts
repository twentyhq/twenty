import { type ContextStore } from '@/context-store/types/ContextStore';

export const DEFAULT_CONTEXT_STORE: ContextStore = {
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
