import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { type DashboardFilterBindingField } from '@/page-layout/dashboard-filters/types/DashboardFilterBindingField';
import { FieldMetadataType } from 'twenty-shared/types';
import { isExpectedSubFieldName } from 'twenty-shared/utils';

export const getDashboardFilterBindingFieldFromRecordFilter = ({
  fieldMetadataId,
  relationTargetFieldMetadataId,
  subFieldName,
}: Pick<
  RecordFilter,
  'fieldMetadataId' | 'relationTargetFieldMetadataId' | 'subFieldName'
>): DashboardFilterBindingField => ({
  fieldMetadataId,
  relationTargetFieldMetadataId: relationTargetFieldMetadataId ?? null,
  subFieldName: isExpectedSubFieldName(
    FieldMetadataType.CURRENCY,
    'amountMicros',
    subFieldName,
  )
    ? null
    : (subFieldName ?? null),
});
