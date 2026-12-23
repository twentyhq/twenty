import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { isFilterValueTypedAsText } from '@/object-record/record-filter/utils/isFilterValueTypedAsText';
import { type CompositeFieldSubFieldName } from '@/settings/data-model/types/CompositeFieldSubFieldName';

export const shouldShowFilterTextInput = ({
  recordFilter,
  subFieldNameUsedInDropdown,
}: {
  recordFilter: RecordFilter;
  subFieldNameUsedInDropdown: CompositeFieldSubFieldName | null | undefined;
}) =>
  isFilterValueTypedAsText({
    type: recordFilter.type,
    subFieldName:
      recordFilter.type === 'ADDRESS'
        ? subFieldNameUsedInDropdown
        : recordFilter.subFieldName,
  });
