import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { type ViewFilter } from '@/views/types/ViewFilter';
import { getViewFiltersToCreate } from '@/views/utils/getViewFiltersToCreate';
import { getViewFiltersToDelete } from '@/views/utils/getViewFiltersToDelete';
import { getViewFiltersToUpdate } from '@/views/utils/getViewFiltersToUpdate';
import { mapRecordFilterToViewFilter } from '@/views/utils/mapRecordFilterToViewFilter';
import { isNonEmptyArray } from 'twenty-shared/utils';

export const areViewFiltersDifferentFromRecordFilters = ({
  viewFilters,
  recordFilters,
}: {
  viewFilters: ViewFilter[];
  recordFilters: RecordFilter[];
}) => {
  const viewFiltersFromRecordFilters = recordFilters.map(
    mapRecordFilterToViewFilter,
  );

  return (
    isNonEmptyArray(
      getViewFiltersToCreate(viewFilters, viewFiltersFromRecordFilters),
    ) ||
    isNonEmptyArray(
      getViewFiltersToDelete(viewFilters, viewFiltersFromRecordFilters),
    ) ||
    isNonEmptyArray(
      getViewFiltersToUpdate(viewFilters, viewFiltersFromRecordFilters),
    )
  );
};
