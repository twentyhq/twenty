import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { isDefined, isFieldMetadataDateKind } from 'twenty-shared/utils';

export const isRecordFilterConnectableToDashboardDateFilter = ({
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
    isFieldMetadataDateKind(fieldMetadataItem.type) &&
    !isDefined(recordFilter.relationTargetFieldMetadataId) &&
    !isDefined(recordFilter.subFieldName)
  );
};
