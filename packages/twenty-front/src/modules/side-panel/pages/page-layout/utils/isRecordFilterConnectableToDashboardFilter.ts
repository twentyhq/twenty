import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { getDashboardFilterKindForField } from '@/page-layout/dashboard-filters/utils/getDashboardFilterKindForField';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined, isExpectedSubFieldName } from 'twenty-shared/utils';

export const isRecordFilterConnectableToDashboardFilter = ({
  recordFilter,
  fieldMetadataItems,
}: {
  recordFilter: Pick<
    RecordFilter,
    'fieldMetadataId' | 'relationTargetFieldMetadataId' | 'subFieldName'
  >;
  fieldMetadataItems: Pick<
    FieldMetadataItem,
    'id' | 'type' | 'relation' | 'isActive'
  >[];
}) => {
  const fieldMetadataItem = fieldMetadataItems.find(
    ({ id }) => id === recordFilter.fieldMetadataId,
  );

  if (!isDefined(fieldMetadataItem) || !fieldMetadataItem.isActive) {
    return false;
  }

  const isCurrencyAmountRule =
    fieldMetadataItem.type === FieldMetadataType.CURRENCY &&
    isExpectedSubFieldName(
      FieldMetadataType.CURRENCY,
      'amountMicros',
      recordFilter.subFieldName,
    );

  return (
    isDefined(getDashboardFilterKindForField(fieldMetadataItem)) &&
    !isDefined(recordFilter.relationTargetFieldMetadataId) &&
    (!isDefined(recordFilter.subFieldName) || isCurrencyAmountRule)
  );
};
