import { isDefined, isMorphRelationHead } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { findAllOthersMorphRelationFlatFieldMetadatasOrThrow } from 'src/engine/metadata-modules/flat-field-metadata/utils/find-all-others-morph-relation-flat-field-metadatas-or-throw.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

export type InverseRelationField = {
  objectMetadataId: string;
  fieldMetadataId: string;
};

const getInverseRelationFields = ({
  relationTargetObjectMetadataId,
  relationTargetFieldMetadataId,
}: Pick<
  FlatFieldMetadata,
  'relationTargetObjectMetadataId' | 'relationTargetFieldMetadataId'
>): InverseRelationField[] =>
  isDefined(relationTargetObjectMetadataId) &&
  isDefined(relationTargetFieldMetadataId)
    ? [
        {
          objectMetadataId: relationTargetObjectMetadataId,
          fieldMetadataId: relationTargetFieldMetadataId,
        },
      ]
    : [];

export const findInverseRelationFieldsToMirrorFieldPermission = ({
  flatFieldMetadata,
  flatObjectMetadata,
  flatFieldMetadataMaps,
}: {
  flatFieldMetadata: FlatFieldMetadata;
  flatObjectMetadata: Pick<FlatObjectMetadata, 'fieldIds'>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): InverseRelationField[] => {
  // A head has no inverse of its own: its permission restricts every target column
  const sourceFlatFieldMetadatas = isMorphRelationHead(flatFieldMetadata)
    ? findAllOthersMorphRelationFlatFieldMetadatasOrThrow({
        flatFieldMetadata,
        flatObjectMetadata,
        flatFieldMetadataMaps,
      })
    : [flatFieldMetadata];

  return sourceFlatFieldMetadatas.flatMap(getInverseRelationFields);
};
