/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type RecordAccessGroupComputationMetadataMaps } from 'src/engine/permissions/internal/access-group/types/record-access-group-computation-metadata-maps.type';
import { findObjectColumnNamesJoinedByRelatedRecordPath } from 'src/engine/permissions/internal/access-group/utils/find-object-column-names-joined-by-related-record-path.util';
import { findObjectColumnNamesReadByRowLevelPermissionPredicates } from 'src/engine/permissions/internal/access-group/utils/find-object-column-names-read-by-row-level-permission-predicates.util';
import { findRelatedRecordPathsFeedingAccessGroups } from 'src/engine/permissions/internal/access-group/utils/find-related-record-paths-feeding-access-groups.util';
import { isRowLevelPermissionPredicateDependingOnlyOnColumnsWrittenByRecordUpdates } from 'src/engine/permissions/internal/access-group/utils/is-row-level-permission-predicate-depending-only-on-columns-written-by-record-updates.util';
import { findAccessGroupValueLookups } from 'src/engine/permissions/internal/access-group/value-lookup/utils/find-access-group-value-lookups.util';

export const isRecordUpdateAffectingAccessGroupsOfWrittenRecords = ({
  updatedColumnNames,
  objectMetadataId,
  metadataMaps,
}: {
  updatedColumnNames: string[];
  objectMetadataId: string;
  metadataMaps: RecordAccessGroupComputationMetadataMaps;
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

  const rowLevelPermissionRulesOfObject = Object.values(
    rolesPermissions,
  ).flatMap(
    ({ objects }) =>
      objects[objectMetadataId]?.rowLevelRecordsPermissions ?? [],
  );
  const rowLevelPermissionPredicates = rowLevelPermissionRulesOfObject.flatMap(
    ({ predicates }) => predicates,
  );
  const areAllRowLevelPermissionPredicatesDependingOnlyOnColumnsWrittenByRecordUpdates =
    rowLevelPermissionPredicates.every((rowLevelPermissionPredicate) =>
      isRowLevelPermissionPredicateDependingOnlyOnColumnsWrittenByRecordUpdates(
        {
          rowLevelPermissionPredicate,
          objectMetadataId,
          flatFieldMetadataMaps,
        },
      ),
    );

  if (
    !areAllRowLevelPermissionPredicatesDependingOnlyOnColumnsWrittenByRecordUpdates
  ) {
    return true;
  }

  const objectColumnNamesReadByRowLevelPermissionPredicates =
    findObjectColumnNamesReadByRowLevelPermissionPredicates({
      rowLevelPermissionPredicates,
      flatObjectMetadata,
      flatFieldMetadataMaps,
    });
  const accessGroupValueLookups = findAccessGroupValueLookups({
    flatObjectMetadata,
    metadataMaps,
  });
  const accessGroupValueLookupKeys = accessGroupValueLookups.flatMap(
    ({ keys }) => keys,
  );
  const objectColumnNamesReadByAccessGroupValueLookups =
    accessGroupValueLookupKeys.map(
      ({ columnName, relationHop }) =>
        relationHop?.sourceColumnName ?? columnName,
    );
  const resolvedRelatedRecordPathsFeedingAccessGroups =
    findRelatedRecordPathsFeedingAccessGroups({
      ...metadataMaps,
      objectMetadataId,
    });
  const objectColumnNamesJoinedByRelatedRecordPaths =
    resolvedRelatedRecordPathsFeedingAccessGroups.flatMap(
      (resolvedRelatedRecordPath) =>
        findObjectColumnNamesJoinedByRelatedRecordPath({
          resolvedRelatedRecordPath,
          objectMetadataId,
        }),
    );
  const objectColumnNamesAffectingAccessGroups = new Set([
    'deletedAt',
    ...objectColumnNamesReadByRowLevelPermissionPredicates,
    ...objectColumnNamesReadByAccessGroupValueLookups,
    ...objectColumnNamesJoinedByRelatedRecordPaths,
  ]);
  const columnNamesWrittenByRecordUpdate = [...updatedColumnNames, 'updatedAt'];

  return columnNamesWrittenByRecordUpdate.some((columnName) =>
    objectColumnNamesAffectingAccessGroups.has(columnName),
  );
};
