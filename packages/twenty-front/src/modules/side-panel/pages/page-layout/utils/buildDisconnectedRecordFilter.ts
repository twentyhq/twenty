import { getDefaultAdvancedFilterOperand } from '@/object-record/advanced-filter/utils/getDefaultAdvancedFilterOperand';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { getDefaultSubFieldNameForCompositeFilterableFieldType } from '@/object-record/record-filter/utils/getDefaultSubFieldNameForCompositeFilterableFieldType';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined, isExpectedSubFieldName } from 'twenty-shared/utils';
import { v4 } from 'uuid';
import { type PageLayoutFilterBinding } from '~/generated-metadata/graphql';

const getDisconnectedSubFieldName = ({
  bindingField,
  type,
}: {
  bindingField: Pick<
    PageLayoutFilterBinding,
    'fieldMetadataId' | 'relationTargetFieldMetadataId' | 'subFieldName'
  >;
  type: RecordFilter['type'];
}) => {
  if (isDefined(bindingField.relationTargetFieldMetadataId)) {
    return null;
  }

  if (
    isExpectedSubFieldName(
      FieldMetadataType.ACTOR,
      'workspaceMemberId',
      bindingField.subFieldName,
    )
  ) {
    return bindingField.subFieldName;
  }

  return getDefaultSubFieldNameForCompositeFilterableFieldType(type);
};

export const buildDisconnectedRecordFilter = ({
  bindingField,
  fieldTypeAndLabel,
  recordFilterGroupId,
  positionInRecordFilterGroup,
}: {
  bindingField: Pick<
    PageLayoutFilterBinding,
    'fieldMetadataId' | 'relationTargetFieldMetadataId' | 'subFieldName'
  >;
  fieldTypeAndLabel: Pick<RecordFilter, 'type' | 'label'>;
  recordFilterGroupId: string;
  positionInRecordFilterGroup: number;
}): RecordFilter => {
  const { type, label } = fieldTypeAndLabel;
  const subFieldName = getDisconnectedSubFieldName({ bindingField, type });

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
