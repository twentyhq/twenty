import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';

type IdentifiedMetadata = { id: string; universalIdentifier: string };

export const findInverseObjectField = ({
  fieldMetadataItem: { type, relation },
  fieldMetadataItems,
  objectMetadataItems,
}: {
  fieldMetadataItem: Pick<FieldMetadataItem, 'type' | 'relation'>;
  fieldMetadataItems: IdentifiedMetadata[];
  objectMetadataItems: IdentifiedMetadata[];
}) => {
  if (type !== FieldMetadataType.RELATION || !isDefined(relation)) {
    return undefined;
  }

  const inverseField = fieldMetadataItems.find(
    ({ id }) => id === relation.targetFieldMetadata.id,
  );
  const inverseObject = objectMetadataItems.find(
    ({ id }) => id === relation.targetObjectMetadata.id,
  );

  if (!isDefined(inverseField) || !isDefined(inverseObject)) {
    return undefined;
  }

  return {
    objectUniversalIdentifier: inverseObject.universalIdentifier,
    fieldUniversalIdentifier: inverseField.universalIdentifier,
  };
};
