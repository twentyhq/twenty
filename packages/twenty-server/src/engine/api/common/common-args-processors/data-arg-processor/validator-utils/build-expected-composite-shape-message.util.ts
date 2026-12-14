import { compositeTypeDefinitions } from 'twenty-shared/types';

import { type CompositeFieldMetadataType } from 'src/engine/metadata-modules/field-metadata/types/composite-field-metadata-type.type';

export const buildExpectedCompositeShapeMessage = (
  fieldType: CompositeFieldMetadataType,
): string => {
  const subFieldNames =
    compositeTypeDefinitions
      .get(fieldType)
      ?.properties.map((property) => property.name) ?? [];

  return `Expected an object with sub-fields: ${subFieldNames.join(', ')}.`;
};
