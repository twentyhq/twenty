import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { isFilterableRelationFieldMetadata } from 'src/engine/api/common/common-args-processors/filter-arg-processor/utils/is-filterable-relation-field-metadata.util';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { resolveEffectiveUniversalFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-universal-flat-entity-property.util';
import { isMorphOrRelationFieldMetadataType } from 'src/engine/utils/is-morph-or-relation-field-metadata-type.util';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';
import {
  RECORD_FILTER_FIELD_PATH_FAILURE_REASON,
  type RecordFilterFieldPathFailureReason,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/constants/record-filter-field-path-failure-reason.constant';

type FlatFieldMetadataMaps =
  AllUniversalFlatEntityMaps['flatFieldMetadataMaps'];

const getRelationType = ({
  universalSettings,
}: Pick<UniversalFlatFieldMetadata, 'universalSettings'>) =>
  isDefined(universalSettings) && 'relationType' in universalSettings
    ? universalSettings.relationType
    : undefined;

// A filter compares a column: a relation has one only as a many-to-one join column
const isComparableFlatFieldMetadata = (
  flatFieldMetadata: UniversalFlatFieldMetadata,
) =>
  !isMorphOrRelationFieldMetadataType(flatFieldMetadata.type) ||
  getRelationType(flatFieldMetadata) === RelationType.MANY_TO_ONE;

const getRelatedObjectMetadataUniversalIdentifiers = ({
  flatFieldMetadata,
  flatFieldMetadataMaps,
}: {
  flatFieldMetadata: UniversalFlatFieldMetadata;
  flatFieldMetadataMaps: FlatFieldMetadataMaps;
}): string[] =>
  (flatFieldMetadata.type === FieldMetadataType.MORPH_RELATION
    ? Object.values(flatFieldMetadataMaps.byUniversalIdentifier).filter(
        (morphFlatFieldMetadata) =>
          isDefined(morphFlatFieldMetadata) &&
          morphFlatFieldMetadata.morphId === flatFieldMetadata.morphId &&
          morphFlatFieldMetadata.objectMetadataUniversalIdentifier ===
            flatFieldMetadata.objectMetadataUniversalIdentifier,
      )
    : [flatFieldMetadata]
  )
    .map(
      (relatedFlatFieldMetadata) =>
        relatedFlatFieldMetadata?.relationTargetObjectMetadataUniversalIdentifier,
    )
    .filter(isDefined);

// Resolves the field a record filter compares, following the paths the query
// layer can build: see isFilterableRelationFieldMetadata.
export const resolveRecordFilterFieldPath = ({
  flatFieldMetadata,
  objectMetadataUniversalIdentifier,
  relationTargetFieldMetadataUniversalIdentifier,
  flatFieldMetadataMaps,
}: {
  flatFieldMetadata: UniversalFlatFieldMetadata;
  objectMetadataUniversalIdentifier: string;
  relationTargetFieldMetadataUniversalIdentifier: string | null | undefined;
  flatFieldMetadataMaps: FlatFieldMetadataMaps;
}):
  | { comparedFlatFieldMetadata: UniversalFlatFieldMetadata }
  | { failureReason: RecordFilterFieldPathFailureReason } => {
  if (
    flatFieldMetadata.objectMetadataUniversalIdentifier !==
    objectMetadataUniversalIdentifier
  ) {
    return {
      failureReason:
        RECORD_FILTER_FIELD_PATH_FAILURE_REASON.NOT_ON_FILTERED_OBJECT,
    };
  }

  if (!isDefined(relationTargetFieldMetadataUniversalIdentifier)) {
    return isComparableFlatFieldMetadata(flatFieldMetadata)
      ? { comparedFlatFieldMetadata: flatFieldMetadata }
      : {
          failureReason:
            RECORD_FILTER_FIELD_PATH_FAILURE_REASON.ONE_TO_MANY_RELATION_COMPARED,
        };
  }

  if (
    !isMorphOrRelationFieldMetadataType(flatFieldMetadata.type) ||
    !isFilterableRelationFieldMetadata({
      type: flatFieldMetadata.type,
      relationType: getRelationType(flatFieldMetadata),
    })
  ) {
    return {
      failureReason:
        RECORD_FILTER_FIELD_PATH_FAILURE_REASON.NOT_A_TRAVERSABLE_RELATION,
    };
  }

  const relationTargetFlatFieldMetadata = findFlatEntityByUniversalIdentifier({
    universalIdentifier: relationTargetFieldMetadataUniversalIdentifier,
    flatEntityMaps: flatFieldMetadataMaps,
  });

  if (
    !isDefined(relationTargetFlatFieldMetadata) ||
    !getRelatedObjectMetadataUniversalIdentifiers({
      flatFieldMetadata,
      flatFieldMetadataMaps,
    }).includes(
      relationTargetFlatFieldMetadata.objectMetadataUniversalIdentifier,
    )
  ) {
    return {
      failureReason:
        RECORD_FILTER_FIELD_PATH_FAILURE_REASON.NOT_ON_RELATION_TARGET_OBJECT,
    };
  }

  if (
    !resolveEffectiveUniversalFlatEntityProperty({
      metadataName: 'fieldMetadata',
      universalFlatEntity: relationTargetFlatFieldMetadata,
      property: 'isActive',
    })
  ) {
    return { failureReason: RECORD_FILTER_FIELD_PATH_FAILURE_REASON.INACTIVE };
  }

  return isComparableFlatFieldMetadata(relationTargetFlatFieldMetadata)
    ? { comparedFlatFieldMetadata: relationTargetFlatFieldMetadata }
    : {
        failureReason:
          RECORD_FILTER_FIELD_PATH_FAILURE_REASON.ONE_TO_MANY_RELATION_COMPARED,
      };
};
