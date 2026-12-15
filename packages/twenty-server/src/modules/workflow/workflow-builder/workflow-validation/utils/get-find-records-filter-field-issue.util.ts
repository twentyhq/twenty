import { isDefined } from 'twenty-shared/utils';
import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { findAllOthersMorphRelationFlatFieldMetadatasOrThrow } from 'src/engine/metadata-modules/flat-field-metadata/utils/find-all-others-morph-relation-flat-field-metadatas-or-throw.util';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

const isNotManyToOneRelation = (flatFieldMetadata: FlatFieldMetadata) =>
  isMorphOrRelationFlatFieldMetadata(flatFieldMetadata) &&
  flatFieldMetadata.settings?.relationType !== RelationType.MANY_TO_ONE;

const getRelatedObjectMetadataIds = ({
  sourceFlatFieldMetadata,
  flatObjectMetadata,
  flatFieldMetadataMaps,
}: {
  sourceFlatFieldMetadata: FlatFieldMetadata;
  flatObjectMetadata: Pick<
    FlatObjectMetadata,
    'id' | 'nameSingular' | 'fieldIds'
  >;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}) =>
  [
    sourceFlatFieldMetadata,
    ...(sourceFlatFieldMetadata.type === FieldMetadataType.MORPH_RELATION
      ? findAllOthersMorphRelationFlatFieldMetadatasOrThrow({
          flatFieldMetadataMaps,
          flatFieldMetadata: sourceFlatFieldMetadata,
          flatObjectMetadata,
        })
      : []),
  ].map(({ relationTargetObjectMetadataId }) => relationTargetObjectMetadataId);

// Mirrors the filter builder: a field of the step's object, or of a record it points to many-to-one
export const getFindRecordsFilterFieldIssue = ({
  fieldMetadataId,
  relationTargetFieldMetadataId,
  flatObjectMetadata,
  flatFieldMetadataMaps,
}: {
  fieldMetadataId: string;
  relationTargetFieldMetadataId?: string | null;
  flatObjectMetadata: Pick<
    FlatObjectMetadata,
    'id' | 'nameSingular' | 'fieldIds'
  >;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): string | undefined => {
  const sourceFlatFieldMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: fieldMetadataId,
    flatEntityMaps: flatFieldMetadataMaps,
  });

  if (
    !isDefined(sourceFlatFieldMetadata) ||
    sourceFlatFieldMetadata.objectMetadataId !== flatObjectMetadata.id
  ) {
    return `field "${fieldMetadataId}" is not a field of ${flatObjectMetadata.nameSingular}.`;
  }

  if (isNotManyToOneRelation(sourceFlatFieldMetadata)) {
    return `"${sourceFlatFieldMetadata.name}" is a one-to-many relation, which a filter cannot compare: find the related records instead and filter them on their relation back to ${flatObjectMetadata.nameSingular}.`;
  }

  if (!isDefined(relationTargetFieldMetadataId)) {
    return undefined;
  }

  if (!isMorphOrRelationFlatFieldMetadata(sourceFlatFieldMetadata)) {
    return `"${sourceFlatFieldMetadata.name}" is not a relation, so it has no related field to filter on: drop relationTargetFieldMetadataId.`;
  }

  const targetFlatFieldMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: relationTargetFieldMetadataId,
    flatEntityMaps: flatFieldMetadataMaps,
  });

  if (
    !isDefined(targetFlatFieldMetadata) ||
    !getRelatedObjectMetadataIds({
      sourceFlatFieldMetadata,
      flatObjectMetadata,
      flatFieldMetadataMaps,
    }).includes(targetFlatFieldMetadata.objectMetadataId)
  ) {
    return `relation target "${relationTargetFieldMetadataId}" is not a field of the record "${sourceFlatFieldMetadata.name}" points to.`;
  }

  if (isNotManyToOneRelation(targetFlatFieldMetadata)) {
    return `"${sourceFlatFieldMetadata.name}.${targetFlatFieldMetadata.name}" is a one-to-many relation, which a filter cannot compare: filter on "${sourceFlatFieldMetadata.name}" itself to match the related record.`;
  }

  return undefined;
};
