import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getDefaultAdvancedFilterOperand } from '@/object-record/advanced-filter/utils/getDefaultAdvancedFilterOperand';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { getDefaultSubFieldNameForCompositeFilterableFieldType } from '@/object-record/record-filter/utils/getDefaultSubFieldNameForCompositeFilterableFieldType';
import { getFilterTypeFromFieldType } from 'twenty-shared/utils';
import { v4 } from 'uuid';

export const buildDisconnectedChartRecordFilter = ({
  fieldMetadataItem,
  recordFilterGroupId,
  positionInRecordFilterGroup,
}: {
  fieldMetadataItem: Pick<FieldMetadataItem, 'id' | 'label' | 'type'>;
  recordFilterGroupId: string;
  positionInRecordFilterGroup: number;
}): RecordFilter => {
  const filterType = getFilterTypeFromFieldType(fieldMetadataItem.type);
  const subFieldName =
    getDefaultSubFieldNameForCompositeFilterableFieldType(filterType);

  return {
    id: v4(),
    fieldMetadataId: fieldMetadataItem.id,
    type: filterType,
    operand: getDefaultAdvancedFilterOperand({ filterType, subFieldName }),
    value: '',
    displayValue: '',
    recordFilterGroupId,
    positionInRecordFilterGroup,
    label: fieldMetadataItem.label,
    subFieldName,
  };
};
