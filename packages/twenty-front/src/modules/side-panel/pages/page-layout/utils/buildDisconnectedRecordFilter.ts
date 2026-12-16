import { getDefaultAdvancedFilterOperand } from '@/object-record/advanced-filter/utils/getDefaultAdvancedFilterOperand';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { getDefaultSubFieldNameForCompositeFilterableFieldType } from '@/object-record/record-filter/utils/getDefaultSubFieldNameForCompositeFilterableFieldType';
import { type DashboardFilterBindingField } from '@/page-layout/dashboard-filters/types/DashboardFilterBindingField';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined, isExpectedSubFieldName } from 'twenty-shared/utils';
import { v4 } from 'uuid';

export const buildDisconnectedRecordFilter = ({
  bindingField,
  fieldTypeAndLabel,
  recordFilterGroupId,
  positionInRecordFilterGroup,
}: {
  bindingField: DashboardFilterBindingField;
  fieldTypeAndLabel: Pick<RecordFilter, 'type' | 'label'>;
  recordFilterGroupId: string;
  positionInRecordFilterGroup: number;
}): RecordFilter => {
  const { type, label } = fieldTypeAndLabel;
  const subFieldName = isDefined(bindingField.relationTargetFieldMetadataId)
    ? null
    : isExpectedSubFieldName(
          FieldMetadataType.ACTOR,
          'workspaceMemberId',
          bindingField.subFieldName,
        )
      ? bindingField.subFieldName
      : getDefaultSubFieldNameForCompositeFilterableFieldType(type);

  return {
    id: v4(),
    fieldMetadataId: bindingField.fieldMetadataId,
    relationTargetFieldMetadataId: bindingField.relationTargetFieldMetadataId,
    type,
    operand: getDefaultAdvancedFilterOperand({
      filterType: type,
      subFieldName,
    }),
    value: '',
    displayValue: '',
    recordFilterGroupId,
    positionInRecordFilterGroup,
    label,
    subFieldName,
  };
};
