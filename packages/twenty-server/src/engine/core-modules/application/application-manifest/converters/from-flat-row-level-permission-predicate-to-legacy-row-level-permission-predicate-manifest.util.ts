import { type FlattenedRowLevelPermissionPredicateManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type UniversalFlatRowLevelPermissionPredicate } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-row-level-permission-predicate.type';

export const fromFlatRowLevelPermissionPredicateToLegacyRowLevelPermissionPredicateManifest =
  ({
    flatRowLevelPermissionPredicate,
  }: {
    flatRowLevelPermissionPredicate: UniversalFlatRowLevelPermissionPredicate;
  }): Omit<
    FlattenedRowLevelPermissionPredicateManifest,
    'rowLevelPermissionRuleUniversalIdentifier'
  > => ({
    universalIdentifier: flatRowLevelPermissionPredicate.universalIdentifier,
    objectUniversalIdentifier:
      flatRowLevelPermissionPredicate.objectMetadataUniversalIdentifier,
    fieldUniversalIdentifier:
      flatRowLevelPermissionPredicate.fieldMetadataUniversalIdentifier,
    ...(isDefined(
      flatRowLevelPermissionPredicate.relationFieldMetadataUniversalIdentifier,
    )
      ? {
          relationFieldUniversalIdentifier:
            flatRowLevelPermissionPredicate.relationFieldMetadataUniversalIdentifier,
        }
      : {}),
    operand: flatRowLevelPermissionPredicate.operand,
    ...(isDefined(flatRowLevelPermissionPredicate.value)
      ? { value: flatRowLevelPermissionPredicate.value }
      : {}),
    ...(isDefined(flatRowLevelPermissionPredicate.subFieldName)
      ? { subFieldName: flatRowLevelPermissionPredicate.subFieldName }
      : {}),
    ...(isDefined(
      flatRowLevelPermissionPredicate.workspaceMemberFieldMetadataUniversalIdentifier,
    )
      ? {
          workspaceMemberFieldUniversalIdentifier:
            flatRowLevelPermissionPredicate.workspaceMemberFieldMetadataUniversalIdentifier,
        }
      : {}),
    ...(isDefined(flatRowLevelPermissionPredicate.workspaceMemberSubFieldName)
      ? {
          workspaceMemberSubFieldName:
            flatRowLevelPermissionPredicate.workspaceMemberSubFieldName,
        }
      : {}),
    ...(isDefined(
      flatRowLevelPermissionPredicate.workspaceMemberRelationFieldMetadataUniversalIdentifier,
    )
      ? {
          workspaceMemberRelationFieldUniversalIdentifier:
            flatRowLevelPermissionPredicate.workspaceMemberRelationFieldMetadataUniversalIdentifier,
        }
      : {}),
    ...(isDefined(
      flatRowLevelPermissionPredicate.workspaceMemberRelationFilterFieldMetadataUniversalIdentifier,
    )
      ? {
          workspaceMemberRelationFilterFieldUniversalIdentifier:
            flatRowLevelPermissionPredicate.workspaceMemberRelationFilterFieldMetadataUniversalIdentifier,
        }
      : {}),
    ...(isDefined(
      flatRowLevelPermissionPredicate.workspaceMemberRelationFilterValues,
    )
      ? {
          workspaceMemberRelationFilterValues:
            flatRowLevelPermissionPredicate.workspaceMemberRelationFilterValues,
        }
      : {}),
    ...(isDefined(
      flatRowLevelPermissionPredicate.rowLevelPermissionPredicateGroupUniversalIdentifier,
    )
      ? {
          predicateGroupUniversalIdentifier:
            flatRowLevelPermissionPredicate.rowLevelPermissionPredicateGroupUniversalIdentifier,
        }
      : {}),
    ...(isDefined(
      flatRowLevelPermissionPredicate.positionInRowLevelPermissionPredicateGroup,
    )
      ? {
          position:
            flatRowLevelPermissionPredicate.positionInRowLevelPermissionPredicateGroup,
        }
      : {}),
  });
