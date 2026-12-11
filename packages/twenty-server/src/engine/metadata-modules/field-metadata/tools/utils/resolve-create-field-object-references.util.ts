import { isDefined } from 'twenty-shared/utils';
import { type z } from 'zod';

import { type MetadataReferenceResolver } from 'src/engine/core-modules/tool-provider/services/metadata-reference-resolver.service';
import { type createFieldMetadataInputSchema } from 'src/engine/metadata-modules/field-metadata/tools/schemas/create-field-metadata-input.schema';

type CreateFieldMetadataInput = z.infer<typeof createFieldMetadataInputSchema>;

export const resolveCreateFieldObjectReferences = ({
  createFieldInput: {
    objectName,
    objectMetadataId,
    relationCreationPayload,
    ...createFieldInput
  },
  metadataReferences,
}: {
  createFieldInput: CreateFieldMetadataInput;
  metadataReferences: MetadataReferenceResolver;
}) => {
  const resolvedObjectMetadataId = metadataReferences.objectIdOrThrow({
    id: objectMetadataId,
    name: objectName,
  });

  if (!isDefined(relationCreationPayload)) {
    return {
      ...createFieldInput,
      objectMetadataId: resolvedObjectMetadataId,
      relationCreationPayload,
    };
  }

  const { targetObjectName, targetObjectMetadataId, ...relation } =
    relationCreationPayload;

  return {
    ...createFieldInput,
    objectMetadataId: resolvedObjectMetadataId,
    relationCreationPayload: {
      ...relation,
      targetObjectMetadataId: metadataReferences.objectIdOrThrow({
        id: targetObjectMetadataId,
        name: targetObjectName,
        argumentName: 'targetObjectName',
      }),
    },
  };
};
