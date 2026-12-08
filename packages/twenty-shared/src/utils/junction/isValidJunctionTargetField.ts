import { type JunctionField } from './JunctionMetadata';
import { doesFieldMetadataItemMatchFieldMetadataId } from './doesFieldMetadataItemMatchFieldMetadataId';
import { getFieldRelations } from './getFieldRelations';
import { isDefined } from '@/utils/validation/isDefined';
import { RelationType } from '@/types';

export const isValidJunctionTargetField = ({
  fieldMetadataItem,
  sourceFieldMetadataId,
}: {
  fieldMetadataItem: JunctionField;
  sourceFieldMetadataId?: string;
}): boolean => {
  // Keep relation direction and source-group exclusion aligned with the server's validateJunctionTargetSettings.
  const relations = getFieldRelations(fieldMetadataItem);

  return (
    relations.length > 0 &&
    relations.every(({ type }) => type === RelationType.MANY_TO_ONE) &&
    (!isDefined(sourceFieldMetadataId) ||
      !doesFieldMetadataItemMatchFieldMetadataId({
        fieldMetadataItem,
        fieldMetadataId: sourceFieldMetadataId,
      }))
  );
};
