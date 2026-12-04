import { type RecordFilterGroup } from '@/object-record/record-filter-group/types/RecordFilterGroup';
import { createContextStoreComponentState } from '@/context-store/utils/createContextStoreComponentState';

export const contextStoreFilterGroupsComponentState =
  createContextStoreComponentState<RecordFilterGroup[]>({
    key: 'contextStoreFilterGroupsComponentState',
    defaultValue: [],
  });
