import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined, isMorphRelationHead } from 'twenty-shared/utils';

import { RelationType } from 'src/engine/metadata-modules/field-metadata/interfaces/relation-type.interface';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { findAllOthersMorphRelationFlatFieldMetadatasOrThrow } from 'src/engine/metadata-modules/flat-field-metadata/utils/find-all-others-morph-relation-flat-field-metadatas-or-throw.util';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

export type InverseRelationField = {
  objectMetadataId: string;
  fieldMetadataId: string;
};

const MIRRORED_RELATION_TYPES: RelationType[] = [
  RelationType.ONE_TO_MANY,
  RelationType.MANY_TO_ONE,
];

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
  if (
    isFlatFieldMetadataOfType(flatFieldMetadata, FieldMetadataType.RELATION)
  ) {
    return MIRRORED_RELATION_TYPES.includes(
      flatFieldMetadata.settings.relationType,
    )
      ? getInverseRelationFields(flatFieldMetadata)
      : [];
  }

  if (
    !isFlatFieldMetadataOfType(
      flatFieldMetadata,
      FieldMetadataType.MORPH_RELATION,
    )
  ) {
    return [];
  }

  if (!isMorphRelationHead(flatFieldMetadata)) {
    return getInverseRelationFields(flatFieldMetadata);
  }

  // A head has no inverse of its own: its permission restricts every target column
  return findAllOthersMorphRelationFlatFieldMetadatasOrThrow({
    flatFieldMetadata,
    flatObjectMetadata,
    flatFieldMetadataMaps,
  }).flatMap(getInverseRelationFields);
};
