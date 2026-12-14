/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { getColumnNameToFieldMetadataIdMap } from 'src/engine/metadata-modules/flat-field-metadata/utils/get-column-name-to-field-metadata-id.util';
import { ROW_LEVEL_PERMISSION_PREDICATE_OPERANDS_DEPENDING_ONLY_ON_COLUMN_VALUES } from 'src/engine/permissions/internal/access-group/constants/row-level-permission-predicate-operands-depending-only-on-column-values.constant';
import { type RecordAccessGroupComputationMetadataMaps } from 'src/engine/permissions/internal/access-group/types/record-access-group-computation-metadata-maps.type';
import { findRelatedRecordPathsFeedingAccessGroups } from 'src/engine/permissions/internal/access-group/utils/find-related-record-paths-feeding-access-groups.util';
import { isAnyFieldWrittenByRecordUpdate } from 'src/engine/permissions/internal/access-group/utils/is-any-field-written-by-record-update.util';

export const isRecordUpdateAffectingAccessGroupsOfWrittenRecords = ({
  updatedColumnNames,
  objectMetadataId,
  metadataMaps,
}: {
  updatedColumnNames: string[];
  objectMetadataId: string;
  metadataMaps: Pick<
    RecordAccessGroupComputationMetadataMaps,
    | 'flatFieldMetadataMaps'
    | 'flatObjectMetadataMaps'
    | 'rolesPermissions'
    | 'resolvedRelatedRecordPaths'
  >;
}): boolean => {
  const { flatFieldMetadataMaps, flatObjectMetadataMaps, rolesPermissions } =
    metadataMaps;
  const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: objectMetadataId,
    flatEntityMaps: flatObjectMetadataMaps,
  });

  if (!isDefined(flatObjectMetadata)) {
    return true;
  }

  const predicates = Object.values(rolesPermissions)
    .flatMap(
      ({ objects }) =>
        objects[objectMetadataId]?.rowLevelRecordsPermissions ?? [],
    )
    .flatMap((rowLevelPermissionRule) => rowLevelPermissionRule.predicates);

  const arePredicatesReadingStoredValuesOfObject = predicates.every(
    ({ operand, fieldMetadataId, relationFieldMetadataId }) =>
      ROW_LEVEL_PERMISSION_PREDICATE_OPERANDS_DEPENDING_ONLY_ON_COLUMN_VALUES.includes(
        operand,
      ) &&
      findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: relationFieldMetadataId ?? fieldMetadataId,
        flatEntityMaps: flatFieldMetadataMaps,
      })?.objectMetadataId === objectMetadataId,
  );

  if (!arePredicatesReadingStoredValuesOfObject) {
    return true;
  }

  const predicateFieldMetadataIds = predicates
    .flatMap(({ fieldMetadataId, relationFieldMetadataId }) => [
      fieldMetadataId,
      relationFieldMetadataId,
    ])
    .filter(isDefined);
  const predicateMorphIds = new Set(
    findManyFlatEntityByIdInFlatEntityMaps({
      flatEntityIds: predicateFieldMetadataIds,
      flatEntityMaps: flatFieldMetadataMaps,
    })
      .map(({ morphId }) => morphId)
      .filter(isDefined),
  );
  const morphSiblingFieldMetadataIds = findManyFlatEntityByIdInFlatEntityMaps({
    flatEntityIds: flatObjectMetadata.fieldIds,
    flatEntityMaps: flatFieldMetadataMaps,
  })
    .filter(
      ({ morphId }) => isDefined(morphId) && predicateMorphIds.has(morphId),
    )
    .map(({ id }) => id);

  const fieldMetadataIdByColumnName = getColumnNameToFieldMetadataIdMap(
    flatObjectMetadata,
    flatFieldMetadataMaps,
  );
  const relatedRecordPathJoinFieldMetadataIds =
    findRelatedRecordPathsFeedingAccessGroups({
      ...metadataMaps,
      objectMetadataId,
    })
      .flatMap(({ hops, targetObjectMetadataId }) =>
        hops.flatMap((hop, hopIndex) => {
          const hopTargetObjectMetadataId =
            hops[hopIndex + 1]?.flatObjectMetadata.id ?? targetObjectMetadataId;

          return [
            ...(hop.flatObjectMetadata.id === objectMetadataId
              ? [hop.sourceColumnName]
              : []),
            ...(hopTargetObjectMetadataId === objectMetadataId
              ? [hop.targetColumnName]
              : []),
          ];
        }),
      )
      .map((columnName) => fieldMetadataIdByColumnName[columnName])
      .filter(isDefined);

  return isAnyFieldWrittenByRecordUpdate({
    updatedColumnNames,
    fieldMetadataIds: new Set([
      ...predicateFieldMetadataIds,
      ...morphSiblingFieldMetadataIds,
      ...relatedRecordPathJoinFieldMetadataIds,
    ]),
    flatObjectMetadata,
    flatFieldMetadataMaps,
  });
};
