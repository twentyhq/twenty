import { type Store } from 'jotai/vanilla/store';

import { currentRecordFilterGroupsComponentState } from '@/object-record/record-filter-group/states/currentRecordFilterGroupsComponentState';
import { anyFieldFilterValueComponentState } from '@/object-record/record-filter/states/anyFieldFilterValueComponentState';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { isStandaloneRecordFilterEmpty } from '@/object-record/record-filter/utils/isStandaloneRecordFilterEmpty';
import { currentRecordSortsComponentState } from '@/object-record/record-sort/states/currentRecordSortsComponentState';
import { type ViewFiltersAndSorts } from '@/views/types/ViewFiltersAndSorts';
import { mapRecordFilterGroupToViewFilterGroup } from '@/views/utils/mapRecordFilterGroupToViewFilterGroup';
import { mapRecordFilterToViewFilter } from '@/views/utils/mapRecordFilterToViewFilter';
import { mapRecordSortToViewSort } from '@/views/utils/mapRecordSortToViewSort';

export const getViewFiltersAndSortsFromRecordIndex = ({
  store,
  recordIndexId,
  viewId,
}: {
  store: Store;
  recordIndexId: string;
  viewId: string;
}): ViewFiltersAndSorts => {
  const instance = { instanceId: recordIndexId };

  return {
    viewFilters: store
      .get(currentRecordFiltersComponentState.atomFamily(instance))
      .filter((recordFilter) => !isStandaloneRecordFilterEmpty(recordFilter))
      .map(mapRecordFilterToViewFilter),
    viewFilterGroups: store
      .get(currentRecordFilterGroupsComponentState.atomFamily(instance))
      .map((recordFilterGroup) =>
        mapRecordFilterGroupToViewFilterGroup({
          recordFilterGroup,
          view: { id: viewId },
        }),
      ),
    viewSorts: store
      .get(currentRecordSortsComponentState.atomFamily(instance))
      .map(mapRecordSortToViewSort),
    anyFieldFilterValue: store.get(
      anyFieldFilterValueComponentState.atomFamily(instance),
    ),
  };
};
