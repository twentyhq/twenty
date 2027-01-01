import { DATE_FILTER_TYPES } from '@/object-record/object-filter-dropdown/constants/DateFilterTypes';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';

export const getFilterValueDropdownType = (
  filterType: RecordFilter['type'],
): 'picker' | 'panel' =>
  DATE_FILTER_TYPES.includes(filterType) || filterType === 'RATING'
    ? 'panel'
    : 'picker';
