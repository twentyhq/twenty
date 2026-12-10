/* @license Enterprise */

import {
  FieldMetadataType,
  type RowLevelPermissionPredicate,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { getColumnNameToFieldMetadataIdMap } from 'src/engine/metadata-modules/flat-field-metadata/utils/get-column-name-to-field-metadata-id.util';
import { type RecordAccessGroupComputationMetadataMaps } from 'src/engine/permissions/internal/access-group/types/record-access-group-computation-metadata-maps.type';
import { findRelatedRecordPathsFeedingAccessGroups } from 'src/engine/permissions/internal/access-group/utils/find-related-record-paths-feeding-access-groups.util';
import { findAccessGroupValueLookups } from 'src/engine/permissions/internal/access-group/value-lookup/utils/find-access-group-value-lookups.util';
import { type ResolvedRelatedRecordPath } from 'src/engine/permissions/internal/related-record-path/types/resolved-related-record-path.type';

const TIME_RELATIVE_OPERANDS: RowLevelPermissionPredicateOperand[] = [
  RowLevelPermissionPredicateOperand.IS_RELATIVE,
  RowLevelPermissionPredicateOperand.IS_IN_PAST,
  RowLevelPermissionPredicateOperand.IS_IN_FUTURE,
  RowLevelPermissionPredicateOperand.IS_TODAY,
];

const GENERATED_COLUMN_FIELD_TYPES: FieldMetadataType[] = [
  FieldMetadataType.TS_VECTOR,
];

const findRelatedRecordPathColumnNamesOfObject = ({
  resolvedPath: { hops, targetObjectMetadataId },
  objectMetadataId,
}: {
  resolvedPath: Pick<
    ResolvedRelatedRecordPath,
    'hops' | 'targetObjectMetadataId'
  >;
  objectMetadataId: string;
}): string[] =>
  hops.flatMap(
    ({ flatObjectMetadata, sourceColumnName, targetColumnName }, hopIndex) => {
      const followingObjectMetadataId =
        hops[hopIndex + 1]?.flatObjectMetadata.id ?? targetObjectMetadataId;

      return [
        ...(flatObjectMetadata.id === objectMetadataId
          ? [sourceColumnName]
          : []),
        ...(followingObjectMetadataId === objectMetadataId
          ? [targetColumnName]
          : []),
      ];
    },
  );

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

  const findField = (fieldMetadataId: string) =>
    findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: fieldMetadataId,
      flatEntityMaps: flatFieldMetadataMaps,
    });
  const predicates = Object.values(rolesPermissions)
    .flatMap(
      ({ objects }) =>
        objects[objectMetadataId]?.rowLevelRecordsPermissions ?? [],
    )
    .flatMap((rowLevelPermissionRule) => rowLevelPermissionRule.predicates);

  const isPredicateTrackedByUpdatedColumns = ({
    operand,
    fieldMetadataId,
    relationFieldMetadataId,
  }: RowLevelPermissionPredicate): boolean => {
    const flatFieldMetadata = findField(
      relationFieldMetadataId ?? fieldMetadataId,
    );

    return (
      !TIME_RELATIVE_OPERANDS.includes(operand) &&
      flatFieldMetadata?.objectMetadataId === objectMetadataId &&
      !GENERATED_COLUMN_FIELD_TYPES.includes(flatFieldMetadata.type)
    );
  };

  if (!predicates.every(isPredicateTrackedByUpdatedColumns)) {
    return true;
  }

  const predicateFieldMetadataIds = new Set(
    predicates
      .flatMap(({ fieldMetadataId, relationFieldMetadataId }) => [
        fieldMetadataId,
        relationFieldMetadataId,
      ])
      .filter(isDefined),
  );
  const predicateMorphIds = new Set(
    [...predicateFieldMetadataIds]
      .map((fieldMetadataId) => findField(fieldMetadataId)?.morphId)
      .filter(isDefined),
  );
  const fieldMetadataIdByColumnName = getColumnNameToFieldMetadataIdMap(
    flatObjectMetadata,
    flatFieldMetadataMaps,
  );
  const isColumnReadByPredicate = (columnName: string): boolean => {
    const fieldMetadataId = fieldMetadataIdByColumnName[columnName];

    if (!isDefined(fieldMetadataId)) {
      return false;
    }

    const morphId = findField(fieldMetadataId)?.morphId;

    return (
      predicateFieldMetadataIds.has(fieldMetadataId) ||
      (isDefined(morphId) && predicateMorphIds.has(morphId))
    );
  };
  const columnNames = [...updatedColumnNames, 'updatedAt'];

  if (
    columnNames.some(
      (columnName) =>
        columnName === 'deletedAt' || isColumnReadByPredicate(columnName),
    )
  ) {
    return true;
  }

  const readColumnNames = new Set([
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

  return columnNames.some((columnName) => readColumnNames.has(columnName));
};
