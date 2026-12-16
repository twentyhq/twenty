import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getRelationTargetFieldLabel } from '@/object-metadata/utils/getRelationTargetFieldLabel';
import { isCompositeFieldType } from '@/object-record/object-filter-dropdown/utils/isCompositeFieldType';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { type UrlSingleFilter } from '@/views/types/UrlSingleFilter';
import { findUrlFilterRelationTargetFieldMetadataItem } from '@/views/utils/findUrlFilterRelationTargetFieldMetadataItem';
import { isNonEmptyString } from '@sniptt/guards';
import {
  getFilterTypeFromFieldType,
  isDefined,
  isExpectedSubFieldName,
} from 'twenty-shared/utils';
import { v7 } from 'uuid';

export const convertUrlSingleFilterToRecordFilter = ({
  urlSingleFilter,
  objectMetadataItem,
  objectMetadataItems,
  recordFilterGroupId,
  positionInGroup,
}: {
  urlSingleFilter: UrlSingleFilter;
  objectMetadataItem: EnrichedObjectMetadataItem;
  objectMetadataItems: EnrichedObjectMetadataItem[];
  recordFilterGroupId?: string;
  positionInGroup: number;
}): RecordFilter | null => {
  const fieldMetadataItem = objectMetadataItem.fields.find(
    (field) => field.name === urlSingleFilter.field,
  );

  if (!isDefined(fieldMetadataItem)) {
    return null;
  }

  const relationTargetFieldMetadataItem = isNonEmptyString(
    urlSingleFilter.relationTargetField,
  )
    ? findUrlFilterRelationTargetFieldMetadataItem({
        fieldMetadataItem,
        relationTargetFieldName: urlSingleFilter.relationTargetField,
        objectMetadataItems,
      })
    : undefined;

  if (
    isNonEmptyString(urlSingleFilter.relationTargetField) &&
    !isDefined(relationTargetFieldMetadataItem)
  ) {
    return null;
  }

  if (isNonEmptyString(urlSingleFilter.subField)) {
    if (!isCompositeFieldType(fieldMetadataItem.type)) {
      return null;
    }

    if (
      !isExpectedSubFieldName(
        fieldMetadataItem.type as Parameters<typeof isExpectedSubFieldName>[0],
        urlSingleFilter.subField as Parameters<
          typeof isExpectedSubFieldName
        >[1],
        urlSingleFilter.subField,
      )
    ) {
      return null;
    }
  }

  const displayValue = urlSingleFilter.value;

  const recordFilter: RecordFilter = {
    id: v7(),
    fieldMetadataId: fieldMetadataItem.id,
    value: urlSingleFilter.value,
    displayValue,
    type: getFilterTypeFromFieldType(
      (relationTargetFieldMetadataItem ?? fieldMetadataItem).type,
    ),
    operand: urlSingleFilter.op,
    label: isDefined(relationTargetFieldMetadataItem)
      ? getRelationTargetFieldLabel({
          sourceFieldMetadataItem: fieldMetadataItem,
          relationTargetFieldMetadataItem,
        })
      : fieldMetadataItem.label,
    positionInRecordFilterGroup: positionInGroup,
    relationTargetFieldMetadataId: relationTargetFieldMetadataItem?.id,
  };

  if (isDefined(recordFilterGroupId)) {
    recordFilter.recordFilterGroupId = recordFilterGroupId;
  }

  if (isNonEmptyString(urlSingleFilter.subField)) {
    recordFilter.subFieldName =
      urlSingleFilter.subField as RecordFilter['subFieldName'];
  }

  return recordFilter;
};
