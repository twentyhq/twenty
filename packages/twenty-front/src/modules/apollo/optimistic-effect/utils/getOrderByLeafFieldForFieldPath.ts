import { type OrderByObjectMetadataItem } from '@/apollo/optimistic-effect/types/OrderByObjectMetadataItem';
import {
  compositeTypeDefinitions,
  type FieldMetadataType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

type OrderByField = OrderByObjectMetadataItem['fields'][number];

export type OrderByLeafField = {
  type: FieldMetadataType;
  options?: OrderByField['options'];
};

// The column an order by path sorts on: a field, a composite sub-field or a field of a related record
export const getOrderByLeafFieldForFieldPath = ({
  fieldPath,
  objectMetadataItem,
  objectMetadataItems,
}: {
  fieldPath: string[];
  objectMetadataItem: Pick<OrderByObjectMetadataItem, 'fields'>;
  objectMetadataItems: OrderByObjectMetadataItem[];
}): OrderByLeafField | undefined => {
  const [fieldName, ...remainingFieldPath] = fieldPath;

  const fieldMetadataItem = objectMetadataItem.fields.find(
    (field) => field.name === fieldName,
  );

  if (!isDefined(fieldMetadataItem)) {
    return undefined;
  }

  if (remainingFieldPath.length === 0) {
    return {
      type: fieldMetadataItem.type,
      options: fieldMetadataItem.options,
    };
  }

  const compositeType = compositeTypeDefinitions.get(fieldMetadataItem.type);

  if (isDefined(compositeType)) {
    const [subFieldName] = remainingFieldPath;

    const compositeProperty = compositeType.properties.find(
      (property) => property.name === subFieldName,
    );

    return isDefined(compositeProperty) && remainingFieldPath.length === 1
      ? { type: compositeProperty.type }
      : undefined;
  }

  const targetObjectMetadataItem = objectMetadataItems.find(
    (item) => item.id === fieldMetadataItem.relation?.targetObjectMetadata.id,
  );

  if (!isDefined(targetObjectMetadataItem)) {
    return undefined;
  }

  return getOrderByLeafFieldForFieldPath({
    fieldPath: remainingFieldPath,
    objectMetadataItem: targetObjectMetadataItem,
    objectMetadataItems,
  });
};
