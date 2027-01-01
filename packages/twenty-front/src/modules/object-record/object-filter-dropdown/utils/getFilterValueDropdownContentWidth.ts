import { DATE_FILTER_TYPES } from '@/object-record/object-filter-dropdown/constants/DateFilterTypes';
import { DATE_PICKER_DROPDOWN_CONTENT_WIDTH } from '@/object-record/object-filter-dropdown/constants/DatePickerDropdownContentWidth';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';

export const getFilterValueDropdownContentWidth = (
  filterType: RecordFilter['type'],
) =>
  DATE_FILTER_TYPES.includes(filterType)
    ? DATE_PICKER_DROPDOWN_CONTENT_WIDTH
    : GenericDropdownContentWidth.ExtraLarge;
