import { isDefined } from 'twenty-shared/utils';
import { type z } from 'zod';

import { resolveObjectMetadataReferenceOrThrow } from 'src/engine/core-modules/tool-provider/utils/resolve-object-metadata-reference-or-throw.util';
import { type createFieldMetadataInputSchema } from 'src/engine/metadata-modules/field-metadata/tools/schemas/create-field-metadata-input.schema';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

type CreateFieldMetadataInput = z.infer<typeof createFieldMetadataInputSchema>;

export const resolveCreateFieldObjectReferences = ({
  createFieldInput: {
    objectName,
    objectMetadataId,
    relationCreationPayload,
    ...createFieldInput
  },
  flatObjectMetadataMaps,
}: {
  createFieldInput: CreateFieldMetadataInput;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
}) => {
  if (!isDefined(relationCreationPayload)) {
    return {
      ...createFieldInput,
      objectMetadataId: resolveObjectMetadataReferenceOrThrow({
        objectMetadataId,
        objectName,
        flatObjectMetadataMaps,
      }),
      relationCreationPayload,
    };
  }

  const { targetObjectName, targetObjectMetadataId, ...relation } =
    relationCreationPayload;

  return {
    ...createFieldInput,
    objectMetadataId: resolveObjectMetadataReferenceOrThrow({
      objectMetadataId,
      objectName,
      flatObjectMetadataMaps,
    }),
    relationCreationPayload: {
      ...relation,
      targetObjectMetadataId: resolveObjectMetadataReferenceOrThrow({
        objectMetadataId: targetObjectMetadataId,
        objectName: targetObjectName,
        flatObjectMetadataMaps,
        argumentName: 'targetObjectName',
      }),
    },
  };
};
