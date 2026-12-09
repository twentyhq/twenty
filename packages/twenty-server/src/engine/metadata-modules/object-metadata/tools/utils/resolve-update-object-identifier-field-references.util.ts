import { isDefined } from 'twenty-shared/utils';
import { type z } from 'zod';

import { resolveFieldMetadataReferenceOrThrow } from 'src/engine/core-modules/tool-provider/utils/resolve-field-metadata-reference-or-throw.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type updateObjectMetadataInputSchema } from 'src/engine/metadata-modules/object-metadata/tools/schemas/update-object-metadata-input.schema';

type UpdateObjectMetadataToolInput = z.infer<
  typeof updateObjectMetadataInputSchema
>;

export const resolveUpdateObjectIdentifierFieldReferences = ({
  updateObjectInput: {
    labelIdentifierFieldName,
    labelIdentifierFieldMetadataId,
    imageIdentifierFieldName,
    imageIdentifierFieldMetadataId,
    ...input
  },
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  updateObjectInput: UpdateObjectMetadataToolInput;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
}) => {
  const resolveIdentifierFieldId = ({
    fieldMetadataId,
    fieldName,
    argumentName,
  }: {
    fieldMetadataId: string | undefined;
    fieldName: string | undefined;
    argumentName: string;
  }) =>
    isDefined(fieldMetadataId) || isDefined(fieldName)
      ? resolveFieldMetadataReferenceOrThrow({
          fieldMetadataId,
          fieldName,
          objectMetadataId: input.id,
          flatObjectMetadataMaps,
          flatFieldMetadataMaps,
          argumentName,
        })
      : undefined;

  const labelIdentifierFieldId = resolveIdentifierFieldId({
    fieldMetadataId: labelIdentifierFieldMetadataId,
    fieldName: labelIdentifierFieldName,
    argumentName: 'labelIdentifierFieldName',
  });
  const imageIdentifierFieldId = resolveIdentifierFieldId({
    fieldMetadataId: imageIdentifierFieldMetadataId,
    fieldName: imageIdentifierFieldName,
    argumentName: 'imageIdentifierFieldName',
  });

  return {
    ...input,
    ...(isDefined(labelIdentifierFieldId)
      ? { labelIdentifierFieldMetadataId: labelIdentifierFieldId }
      : {}),
    ...(isDefined(imageIdentifierFieldId)
      ? { imageIdentifierFieldMetadataId: imageIdentifierFieldId }
      : {}),
  };
};
