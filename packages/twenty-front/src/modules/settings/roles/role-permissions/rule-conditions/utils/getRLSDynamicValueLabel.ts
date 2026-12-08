/* @license Enterprise */

import { t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getCompositeSubFieldLabel } from '@/object-record/object-filter-dropdown/utils/getCompositeSubFieldLabel';
import { isCompositeFieldType } from '@/object-record/object-filter-dropdown/utils/isCompositeFieldType';
import { type RLSDynamicValue } from '@/object-record/record-filter/types/RecordFilter';
import { isValidSubFieldName } from '@/settings/data-model/utils/isValidSubFieldName';

type RLSDynamicValueFieldMetadataItem = Pick<
  FieldMetadataItem,
  'id' | 'name' | 'label' | 'type' | 'options'
>;

// Path to the member value a condition compares against, e.g. "Name / First name"
// or "Memberships (Role: Lead) / Company"; null when it is the member itself
export const getRLSDynamicValueLabel = ({
  dynamicValue,
  fieldMetadataItems,
}: {
  dynamicValue: RLSDynamicValue;
  fieldMetadataItems: RLSDynamicValueFieldMetadataItem[];
}): string | null => {
  const findField = (fieldMetadataId: string | null | undefined) =>
    fieldMetadataItems.find((field) => field.id === fieldMetadataId);

  const getFieldLabel = (field: RLSDynamicValueFieldMetadataItem | undefined) =>
    field?.label ?? t`Unknown field`;

  const relationField = findField(
    dynamicValue.workspaceMemberRelationFieldMetadataId,
  );
  const comparedField = findField(dynamicValue.workspaceMemberFieldMetadataId);
  const isRelationPath = isDefined(
    dynamicValue.workspaceMemberRelationFieldMetadataId,
  );

  if (!isRelationPath && comparedField?.name === 'id') {
    return null;
  }

  const getRelationSegment = () => {
    const filterField = findField(
      dynamicValue.workspaceMemberRelationFilterFieldMetadataId,
    );
    const filterValues = dynamicValue.workspaceMemberRelationFilterValues;

    if (!isDefined(filterField) || !isNonEmptyArray(filterValues)) {
      return getFieldLabel(relationField);
    }

    const filterValueLabels = filterValues
      .map(
        (filterValue) =>
          filterField.options?.find((option) => option.value === filterValue)
            ?.label ?? filterValue,
      )
      .join(', ');

    return `${getFieldLabel(relationField)} (${filterField.label}: ${filterValueLabels})`;
  };

  const subFieldName = dynamicValue.workspaceMemberSubFieldName;
  const subFieldLabel =
    isDefined(comparedField) &&
    isDefined(subFieldName) &&
    isValidSubFieldName(subFieldName) &&
    isCompositeFieldType(comparedField.type)
      ? getCompositeSubFieldLabel(comparedField.type, subFieldName)
      : null;

  return [
    isRelationPath ? getRelationSegment() : null,
    getFieldLabel(comparedField),
    subFieldLabel,
  ]
    .filter(isNonEmptyString)
    .join(' / ');
};
