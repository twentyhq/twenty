import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';

export const isFilterableRelationFieldMetadata = (
  fieldMetadata: FlatFieldMetadata<
    FieldMetadataType.RELATION | FieldMetadataType.MORPH_RELATION
  >,
): boolean =>
  fieldMetadata.settings?.relationType === RelationType.MANY_TO_ONE ||
  (isFlatFieldMetadataOfType(fieldMetadata, FieldMetadataType.RELATION) &&
    fieldMetadata.settings?.relationType === RelationType.ONE_TO_MANY);
