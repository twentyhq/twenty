import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { getDashboardFilterTypeForFieldType } from '@/page-layout/dashboard-filters/utils/getDashboardFilterTypeForFieldType';
import { isDefined } from 'twenty-shared/utils';

export const isRecordFilterConnectableToDashboardFilter = ({
  recordFilter,
  fieldMetadataItems,
}: {
  recordFilter: Pick<
    RecordFilter,
    'fieldMetadataId' | 'relationTargetFieldMetadataId' | 'subFieldName'
  >;
  fieldMetadataItems: Pick<FieldMetadataItem, 'id' | 'type' | 'isActive'>[];
}) => {
  const fieldMetadataItem = fieldMetadataItems.find(
    ({ id }) => id === recordFilter.fieldMetadataId,
  );

  if (!isDefined(fieldMetadataItem) || !fieldMetadataItem.isActive) {
    return false;
  }

  return (
    isDefined(getDashboardFilterTypeForFieldType(fieldMetadataItem.type)) &&
    !isDefined(recordFilter.relationTargetFieldMetadataId) &&
    !isDefined(recordFilter.subFieldName)
  );
};
