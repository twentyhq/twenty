import { isNonEmptyArray } from 'twenty-shared/utils';

import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { type ViewFilter } from '@/views/types/ViewFilter';
import { getViewFiltersToCreate } from '@/views/utils/getViewFiltersToCreate';
import { getViewFiltersToUpdate } from '@/views/utils/getViewFiltersToUpdate';
import { mapRecordFilterToViewFilter } from '@/views/utils/mapRecordFilterToViewFilter';

export const isRecordFilterChangedFromView = ({
  recordFilter,
  viewFilters,
}: {
  recordFilter: RecordFilter;
  viewFilters: ViewFilter[];
}) => {
  const newViewFilters = [mapRecordFilterToViewFilter(recordFilter)];

  return (
    isNonEmptyArray(getViewFiltersToCreate(viewFilters, newViewFilters)) ||
    isNonEmptyArray(getViewFiltersToUpdate(viewFilters, newViewFilters))
  );
};
