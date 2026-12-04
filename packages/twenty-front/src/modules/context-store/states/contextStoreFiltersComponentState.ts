import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { createContextStoreComponentState } from '@/context-store/utils/createContextStoreComponentState';

export const contextStoreFiltersComponentState =
  createContextStoreComponentState<RecordFilter[]>({
    key: 'contextStoreFiltersComponentState',
    defaultValue: [],
  });
