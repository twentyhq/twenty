/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type UniversalFlatRowLevelPermissionPredicate } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-row-level-permission-predicate.type';

export const listFieldUniversalIdentifiersComparedByRowLevelPermissionPredicate =
  ({
    fieldMetadataUniversalIdentifier,
    workspaceMemberFieldMetadataUniversalIdentifier,
    workspaceMemberRelationFilterFieldMetadataUniversalIdentifier,
  }: Pick<
    UniversalFlatRowLevelPermissionPredicate,
    | 'fieldMetadataUniversalIdentifier'
    | 'workspaceMemberFieldMetadataUniversalIdentifier'
    | 'workspaceMemberRelationFilterFieldMetadataUniversalIdentifier'
  >): string[] =>
    [
      fieldMetadataUniversalIdentifier,
      workspaceMemberFieldMetadataUniversalIdentifier,
      workspaceMemberRelationFilterFieldMetadataUniversalIdentifier,
    ].filter(isDefined);
