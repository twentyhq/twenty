/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type RecordAccessGroupComputationMetadataMaps } from 'src/engine/permissions/internal/access-group/types/record-access-group-computation-metadata-maps.type';
import { findColumnNamesReadByRlsRulePredicates } from 'src/engine/permissions/internal/access-group/utils/find-column-names-read-by-rls-rule-predicates.util';
import { findRelatedRecordPathColumnNamesOfObject } from 'src/engine/permissions/internal/access-group/utils/find-related-record-path-column-names-of-object.util';
import { findRelatedRecordPathsFeedingAccessGroups } from 'src/engine/permissions/internal/access-group/utils/find-related-record-paths-feeding-access-groups.util';
import { isRlsRulePredicateTrackedByUpdatedColumns } from 'src/engine/permissions/internal/access-group/utils/is-rls-rule-predicate-tracked-by-updated-columns.util';
import { findAccessGroupValueLookups } from 'src/engine/permissions/internal/access-group/value-lookup/utils/find-access-group-value-lookups.util';

export const isRecordUpdateAffectingOwnAccessGroups = ({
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

  const predicates = Object.values(rolesPermissions)
    .flatMap(
      ({ objects }) =>
        objects[objectMetadataId]?.rowLevelRecordsPermissions ?? [],
    )
    .flatMap((rowLevelPermissionRule) => rowLevelPermissionRule.predicates);
  const areAllPredicatesTrackedByUpdatedColumns = predicates.every(
    (predicate) =>
      isRlsRulePredicateTrackedByUpdatedColumns({
        predicate,
        objectMetadataId,
        flatFieldMetadataMaps,
      }),
  );

  if (!areAllPredicatesTrackedByUpdatedColumns) {
    return true;
  }

  const columnNamesAffectingAccessGroups = new Set([
    'deletedAt',
    ...findColumnNamesReadByRlsRulePredicates({
      predicates,
      flatObjectMetadata,
      flatFieldMetadataMaps,
    }),
    ...findAccessGroupValueLookups({ flatObjectMetadata, metadataMaps })
      .flatMap(({ keys }) => keys)
      .map(
        ({ columnName, relationHop }) =>
          relationHop?.sourceColumnName ?? columnName,
      ),
    ...findRelatedRecordPathsFeedingAccessGroups({
      ...metadataMaps,
      objectMetadataId,
    }).flatMap((resolvedPath) =>
      findRelatedRecordPathColumnNamesOfObject({
        resolvedPath,
        objectMetadataId,
      }),
    ),
  ]);

  return [...updatedColumnNames, 'updatedAt'].some((columnName) =>
    columnNamesAffectingAccessGroups.has(columnName),
  );
};
