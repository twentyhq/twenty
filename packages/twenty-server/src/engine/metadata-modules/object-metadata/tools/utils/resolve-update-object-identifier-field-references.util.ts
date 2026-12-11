import { isDefined } from 'twenty-shared/utils';
import { type z } from 'zod';

import { type MetadataReferenceResolver } from 'src/engine/core-modules/tool-provider/services/metadata-reference-resolver.service';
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
  metadataReferences,
}: {
  updateObjectInput: UpdateObjectMetadataToolInput;
  metadataReferences: MetadataReferenceResolver;
}) => {
  const labelIdentifierFieldId = metadataReferences.optionalFieldIdOrThrow({
    objectMetadataId: input.id,
    id: labelIdentifierFieldMetadataId,
    name: labelIdentifierFieldName,
    argumentName: 'labelIdentifierFieldName',
  });
  const imageIdentifierFieldId = metadataReferences.optionalFieldIdOrThrow({
    objectMetadataId: input.id,
    id: imageIdentifierFieldMetadataId,
    name: imageIdentifierFieldName,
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
