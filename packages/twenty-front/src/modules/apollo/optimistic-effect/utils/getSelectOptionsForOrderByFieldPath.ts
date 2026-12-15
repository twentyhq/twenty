import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

export const getSelectOptionsForOrderByFieldPath = ({
  fieldPath,
  objectMetadataItem,
  objectMetadataItems,
}: {
  fieldPath: string[];
  objectMetadataItem: EnrichedObjectMetadataItem;
  objectMetadataItems: EnrichedObjectMetadataItem[];
}): FieldMetadataItemOption[] | undefined => {
  const [fieldName, ...remainingFieldPath] = fieldPath;

  const fieldMetadataItem = objectMetadataItem.fields.find(
    (field) => field.name === fieldName,
  );

  if (!isDefined(fieldMetadataItem)) {
    return undefined;
  }

  if (remainingFieldPath.length === 0) {
    return fieldMetadataItem.type === FieldMetadataType.SELECT ||
      fieldMetadataItem.type === FieldMetadataType.MULTI_SELECT
      ? (fieldMetadataItem.options ?? undefined)
      : undefined;
  }

  const targetObjectMetadataItem = objectMetadataItems.find(
    (item) => item.id === fieldMetadataItem.relation?.targetObjectMetadata.id,
  );

  if (!isDefined(targetObjectMetadataItem)) {
    return undefined;
  }

  return getSelectOptionsForOrderByFieldPath({
    fieldPath: remainingFieldPath,
    objectMetadataItem: targetObjectMetadataItem,
    objectMetadataItems,
  });
};
