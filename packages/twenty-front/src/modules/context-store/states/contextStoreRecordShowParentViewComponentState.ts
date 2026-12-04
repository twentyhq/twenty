import { type RecordFilterGroup } from '@/object-record/record-filter-group/types/RecordFilterGroup';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { type RecordSort } from '@/object-record/record-sort/types/RecordSort';
import { createContextStoreComponentState } from '@/context-store/utils/createContextStoreComponentState';

type RecordShowParentViewComponentState = {
  parentViewComponentId: string;
  parentViewObjectNameSingular: string;
  parentViewFilterGroups: RecordFilterGroup[];
  parentViewFilters: RecordFilter[];
  parentViewSorts: RecordSort[];
};

export const contextStoreRecordShowParentViewComponentState =
  createContextStoreComponentState<
    RecordShowParentViewComponentState | undefined | null
  >({
    key: 'contextStoreRecordShowParentViewComponentState',
    defaultValue: undefined,
  });
