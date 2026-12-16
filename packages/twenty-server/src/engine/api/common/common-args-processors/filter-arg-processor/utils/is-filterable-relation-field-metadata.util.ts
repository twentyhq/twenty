import { FieldMetadataType, RelationType } from 'twenty-shared/types';

export const isFilterableRelationFieldMetadata = ({
  type,
  relationType,
}: {
  type: FieldMetadataType.RELATION | FieldMetadataType.MORPH_RELATION;
  relationType: RelationType | undefined;
}): boolean =>
  relationType === RelationType.MANY_TO_ONE ||
  (type === FieldMetadataType.RELATION &&
    relationType === RelationType.ONE_TO_MANY);
