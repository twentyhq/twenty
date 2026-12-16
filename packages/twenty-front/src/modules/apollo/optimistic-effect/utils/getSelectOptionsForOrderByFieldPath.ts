import { type OrderByObjectMetadataItem } from '@/apollo/optimistic-effect/types/OrderByObjectMetadataItem';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

type OrderBySelectOption = NonNullable<
  OrderByObjectMetadataItem['fields'][number]['options']
>[number];

export const getSelectOptionsForOrderByFieldPath = ({
  fieldPath,
  objectMetadataItem,
  objectMetadataItems,
}: {
  fieldPath: string[];
  objectMetadataItem: Pick<OrderByObjectMetadataItem, 'fields'>;
  objectMetadataItems: OrderByObjectMetadataItem[];
}): OrderBySelectOption[] | undefined => {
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
