import { isDefined } from 'twenty-shared/utils';
import { type z } from 'zod';

import { type MetadataReferenceResolver } from 'src/engine/core-modules/tool-provider/types/metadata-reference-resolver.type';
import { type createFieldMetadataInputSchema } from 'src/engine/metadata-modules/field-metadata/tools/schemas/create-field-metadata-input.schema';

type CreateFieldMetadataInput = z.infer<typeof createFieldMetadataInputSchema>;

type RelationCreationPayloadInput = NonNullable<
  CreateFieldMetadataInput['relationCreationPayload']
>;

export const resolveCreateFieldObjectReferences = ({
  createFieldInput: {
    objectName,
    objectMetadataId,
    relationCreationPayload,
    morphRelationsCreationPayload,
    ...createFieldInput
  },
  metadataReferences,
}: {
  createFieldInput: CreateFieldMetadataInput;
  metadataReferences: MetadataReferenceResolver;
}) => {
  const resolveRelationTarget = ({
    targetObjectName,
    targetObjectMetadataId,
    ...relation
  }: RelationCreationPayloadInput) => ({
    ...relation,
    targetObjectMetadataId: metadataReferences.objectIdOrThrow({
      id: targetObjectMetadataId,
      name: targetObjectName,
      argumentName: 'targetObjectName',
    }),
  });

  return {
    ...createFieldInput,
    objectMetadataId: metadataReferences.objectIdOrThrow({
      id: objectMetadataId,
      name: objectName,
    }),
    relationCreationPayload: isDefined(relationCreationPayload)
      ? resolveRelationTarget(relationCreationPayload)
      : undefined,
    morphRelationsCreationPayload: morphRelationsCreationPayload?.map(
      resolveRelationTarget,
    ),
  };
};
