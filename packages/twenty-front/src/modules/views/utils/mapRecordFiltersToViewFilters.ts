import { isDefined } from 'twenty-shared/utils';

import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { isRecordFilterConsideredEmpty } from '@/object-record/record-filter/utils/isRecordFilterConsideredEmpty';
import { type ViewFilter } from '@/views/types/ViewFilter';
import { mapRecordFilterToViewFilter } from '@/views/utils/mapRecordFilterToViewFilter';

// A chip left empty is about to be removed, while an advanced filter keeps its empty rows
export const mapRecordFiltersToViewFilters = (
  recordFilters: RecordFilter[],
): ViewFilter[] =>
  recordFilters
    .filter(
      (recordFilter) =>
        isDefined(recordFilter.recordFilterGroupId) ||
        !isRecordFilterConsideredEmpty(recordFilter),
    )
    .map(mapRecordFilterToViewFilter);
