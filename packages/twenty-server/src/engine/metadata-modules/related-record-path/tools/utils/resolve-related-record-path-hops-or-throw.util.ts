/* @license Enterprise */

import { type MetadataReferenceResolver } from 'src/engine/core-modules/tool-provider/services/metadata-reference-resolver.service';

type RelatedRecordPathHopsInput = {
  objectName?: string;
  objectMetadataId?: string;
  firstFieldName?: string;
  firstFieldMetadataId?: string;
  secondFieldName?: string | null;
  secondFieldMetadataId?: string | null;
  thirdFieldName?: string | null;
  thirdFieldMetadataId?: string | null;
};

// Each hop is looked up on the object the previous hop reaches
export const resolveRelatedRecordPathHopsOrThrow = ({
  input,
  metadataReferences,
}: {
  input: RelatedRecordPathHopsInput;
  metadataReferences: MetadataReferenceResolver;
}) => {
  const objectMetadataId = metadataReferences.objectIdOrThrow({
    id: input.objectMetadataId,
    name: input.objectName,
  });

  const firstFieldMetadataId = metadataReferences.fieldIdOrThrow({
    objectMetadataId,
    id: input.firstFieldMetadataId,
    name: input.firstFieldName,
    argumentName: 'firstFieldName',
  });
  const secondHopObjectMetadataId =
    metadataReferences.relationTargetObjectId(firstFieldMetadataId) ??
    objectMetadataId;

  const secondFieldMetadataId = metadataReferences.optionalFieldIdOrThrow({
    objectMetadataId: secondHopObjectMetadataId,
    id: input.secondFieldMetadataId,
    name: input.secondFieldName,
    argumentName: 'secondFieldName',
  });

  const thirdFieldMetadataId = metadataReferences.optionalFieldIdOrThrow({
    objectMetadataId:
      metadataReferences.relationTargetObjectId(secondFieldMetadataId) ??
      secondHopObjectMetadataId,
    id: input.thirdFieldMetadataId,
    name: input.thirdFieldName,
    argumentName: 'thirdFieldName',
  });

  return {
    objectMetadataId,
    firstFieldMetadataId,
    secondFieldMetadataId,
    thirdFieldMetadataId,
  };
};
