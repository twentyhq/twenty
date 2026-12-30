import { getCompositeSubFieldLabel } from '@/object-record/object-filter-dropdown/utils/getCompositeSubFieldLabel';
import { isCompositeFieldType } from '@/object-record/object-filter-dropdown/utils/isCompositeFieldType';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { getDefaultSubFieldNameForCompositeFilterableFieldType } from '@/object-record/record-filter/utils/getDefaultSubFieldNameForCompositeFilterableFieldType';
import { isValidSubFieldName } from '@/settings/data-model/utils/isValidSubFieldName';
import { isNonEmptyString } from '@sniptt/guards';
import { FieldMetadataType } from '~/generated-metadata/graphql';

export const getRecordFilterChipFieldLabel = ({
  recordFilter: { label, subFieldName },
  fieldType,
}: {
  recordFilter: Pick<RecordFilter, 'label' | 'subFieldName'>;
  fieldType: FieldMetadataType;
}) => {
  if (
    !isCompositeFieldType(fieldType) ||
    fieldType === FieldMetadataType.ACTOR ||
    !isNonEmptyString(subFieldName) ||
    !isValidSubFieldName(subFieldName)
  ) {
    return label;
  }

  const isDefaultSubField =
    subFieldName ===
    getDefaultSubFieldNameForCompositeFilterableFieldType(fieldType);

  if (isDefaultSubField) {
    return label;
  }

  const subFieldLabel = getCompositeSubFieldLabel(fieldType, subFieldName);

  return isNonEmptyString(subFieldLabel)
    ? `${label} / ${subFieldLabel}`
    : label;
};
