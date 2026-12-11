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

// e.g. "Name / First Name" or "Memberships (Role: Lead) / Company"; null for the member itself
export const getRLSDynamicValueLabel = ({
  dynamicValue,
  fieldMetadataItemByIdMap,
}: {
  dynamicValue: RLSDynamicValue;
  fieldMetadataItemByIdMap: Map<string, RLSDynamicValueFieldMetadataItem>;
}): string | null => {
  const findField = (fieldMetadataId: string | null | undefined) =>
    isDefined(fieldMetadataId)
      ? fieldMetadataItemByIdMap.get(fieldMetadataId)
      : undefined;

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

  const getSubFieldLabel = () => {
    const subFieldName = dynamicValue.workspaceMemberSubFieldName;

    if (
      !isDefined(comparedField) ||
      !isCompositeFieldType(comparedField.type)
    ) {
      return null;
    }

    if (!isDefined(subFieldName) || !isValidSubFieldName(subFieldName)) {
      return null;
    }

    return getCompositeSubFieldLabel(comparedField.type, subFieldName);
  };

  return [
    isRelationPath ? getRelationSegment() : null,
    getFieldLabel(comparedField),
    getSubFieldLabel(),
  ]
    .filter(isNonEmptyString)
    .join(' / ');
};
