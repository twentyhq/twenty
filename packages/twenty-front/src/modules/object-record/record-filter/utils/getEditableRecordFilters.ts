import { type RecordFilterGroup } from '@/object-record/record-filter-group/types/RecordFilterGroup';
import { removeEmptyRecordFilterGroups } from '@/object-record/record-filter-group/utils/removeEmptyRecordFilterGroups';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { isDefined } from 'twenty-shared/utils';

export const getEditableRecordFilters = ({
  recordFilters,
  recordFilterGroups,
  reservedFieldMetadataId,
}: {
  recordFilters: RecordFilter[];
  recordFilterGroups: RecordFilterGroup[];
  reservedFieldMetadataId?: string;
}) => {
  if (!isDefined(reservedFieldMetadataId)) {
    return { recordFilters, recordFilterGroups };
  }

  const editableFilters = recordFilters.filter(
    (filter) =>
      filter.fieldMetadataId !== reservedFieldMetadataId &&
      filter.relationTargetFieldMetadataId !== reservedFieldMetadataId,
  );

  if (editableFilters.length === recordFilters.length) {
    return { recordFilters, recordFilterGroups };
  }

  return {
    recordFilters: editableFilters,
    recordFilterGroups: removeEmptyRecordFilterGroups({
      recordFilters: editableFilters,
      recordFilterGroups,
    }),
  };
};
