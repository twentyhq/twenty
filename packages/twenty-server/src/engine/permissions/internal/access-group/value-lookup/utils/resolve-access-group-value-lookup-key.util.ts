/* @license Enterprise */

import {
  FieldMetadataType,
  type RowLevelPermissionPredicate,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';
import {
  isDefined,
  isWorkspaceMemberFieldCompatibleWithRlsPredicate,
} from 'twenty-shared/utils';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type RecordAccessGroupSQLConditionMetadataMaps } from 'src/engine/permissions/internal/access-group/types/record-access-group-sql-condition-metadata-maps.type';
import { type AccessGroupValueLookupKey } from 'src/engine/permissions/internal/access-group/value-lookup/types/access-group-value-lookup-key.type';
import { buildMemberFieldKey } from 'src/engine/permissions/internal/rls/utils/build-member-field-key.util';
import { findRelationJoinColumnsOrThrow } from 'src/engine/permissions/internal/rls/utils/find-relation-join-columns-or-throw.util';
import { isManyToOneFlatFieldMetadata } from 'src/engine/twenty-orm/utils/is-many-to-one-flat-field-metadata.util';

const SINGLE_VALUE_FIELD_TYPES: FieldMetadataType[] = [
  FieldMetadataType.UUID,
  FieldMetadataType.SELECT,
  FieldMetadataType.RELATION,
];

// The filter matches substrings, which equals membership only in the bare ids the platform writes
const isMemberIdListPredicate = ({
  predicate,
  fieldMetadata,
}: {
  predicate: Pick<
    RowLevelPermissionPredicate,
    'operand' | 'workspaceMemberFieldMetadataId' | 'relationFieldMetadataId'
  >;
  fieldMetadata: Pick<OrmFlatFieldMetadata, 'type' | 'isSystem'>;
}): boolean =>
  fieldMetadata.type === FieldMetadataType.ARRAY &&
  fieldMetadata.isSystem &&
  predicate.operand === RowLevelPermissionPredicateOperand.CONTAINS &&
  isDefined(predicate.workspaceMemberFieldMetadataId) &&
  !isDefined(predicate.relationFieldMetadataId);

const findSingleValueColumnName = ({
  fieldMetadata,
  flatFieldMetadataMaps,
}: {
  fieldMetadata: OrmFlatFieldMetadata | undefined;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
}): string | null => {
  if (
    !isDefined(fieldMetadata) ||
    !SINGLE_VALUE_FIELD_TYPES.includes(fieldMetadata.type)
  ) {
    return null;
  }

  if (fieldMetadata.type !== FieldMetadataType.RELATION) {
    return fieldMetadata.name;
  }

  return isMorphOrRelationFlatFieldMetadata(fieldMetadata) &&
    isManyToOneFlatFieldMetadata(fieldMetadata)
    ? findRelationJoinColumnsOrThrow({
        relationFieldMetadata: fieldMetadata,
        flatFieldMetadataMaps,
      }).sourceColumnName
    : null;
};

const isMemberValueComparableToField = ({
  predicate,
  fieldMetadata,
  flatFieldMetadataMaps,
}: {
  predicate: Pick<
    RowLevelPermissionPredicate,
    'workspaceMemberFieldMetadataId' | 'workspaceMemberSubFieldName'
  >;
  fieldMetadata: OrmFlatFieldMetadata;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
}): boolean => {
  const workspaceMemberFieldMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: predicate.workspaceMemberFieldMetadataId ?? '',
    flatEntityMaps: flatFieldMetadataMaps,
  });

  return (
    isDefined(workspaceMemberFieldMetadata) &&
    !isDefined(predicate.workspaceMemberSubFieldName) &&
    SINGLE_VALUE_FIELD_TYPES.includes(workspaceMemberFieldMetadata.type) &&
    isWorkspaceMemberFieldCompatibleWithRlsPredicate({
      fieldType: fieldMetadata.type,
      workspaceMemberFieldType: workspaceMemberFieldMetadata.type,
    })
  );
};

export const resolveAccessGroupValueLookupKey = ({
  predicate,
  metadataMaps,
}: {
  predicate: RowLevelPermissionPredicate;
  metadataMaps: RecordAccessGroupSQLConditionMetadataMaps;
}): AccessGroupValueLookupKey | null => {
  const fieldMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: predicate.fieldMetadataId,
    flatEntityMaps: metadataMaps.flatFieldMetadataMaps,
  });
  const isArrayColumn =
    isDefined(fieldMetadata) &&
    isMemberIdListPredicate({ predicate, fieldMetadata });
  const columnName = isArrayColumn
    ? fieldMetadata.name
    : findSingleValueColumnName({
        fieldMetadata,
        flatFieldMetadataMaps: metadataMaps.flatFieldMetadataMaps,
      });
  const isMemberBound = isDefined(predicate.workspaceMemberFieldMetadataId);

  if (
    !isDefined(fieldMetadata) ||
    !isDefined(columnName) ||
    isDefined(predicate.subFieldName) ||
    (!isArrayColumn &&
      predicate.operand !== RowLevelPermissionPredicateOperand.IS) ||
    (isMemberBound &&
      !isMemberValueComparableToField({
        predicate,
        fieldMetadata,
        flatFieldMetadataMaps: metadataMaps.flatFieldMetadataMaps,
      }))
  ) {
    return null;
  }

  const memberFieldKey = isMemberBound ? buildMemberFieldKey(predicate) : null;

  if (!isDefined(predicate.relationFieldMetadataId)) {
    return { memberFieldKey, columnName, isArrayColumn, relationHop: null };
  }

  const relationFieldMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: predicate.relationFieldMetadataId,
    flatEntityMaps: metadataMaps.flatFieldMetadataMaps,
  });
  const targetFlatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: relationFieldMetadata?.relationTargetObjectMetadataId ?? '',
    flatEntityMaps: metadataMaps.flatObjectMetadataMaps,
  });

  if (
    !isDefined(relationFieldMetadata) ||
    relationFieldMetadata.type !== FieldMetadataType.RELATION ||
    !isMorphOrRelationFlatFieldMetadata(relationFieldMetadata) ||
    !isDefined(targetFlatObjectMetadata)
  ) {
    return null;
  }

  return {
    memberFieldKey,
    columnName,
    isArrayColumn,
    relationHop: {
      targetFlatObjectMetadata,
      ...findRelationJoinColumnsOrThrow({
        relationFieldMetadata,
        flatFieldMetadataMaps: metadataMaps.flatFieldMetadataMaps,
      }),
    },
  };
};
