/* @license Enterprise */

import { type RowLevelPermissionPredicate } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import {
  type RlsWorkspaceMemberPredicates,
  type WorkspaceMemberBoundPredicate,
} from 'src/engine/permissions/internal/rls/types/rls-workspace-member-predicates.type';
import { buildMemberFieldKey } from 'src/engine/permissions/internal/rls/utils/build-member-field-key.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

const isWorkspaceMemberBoundPredicate = (
  predicate: RowLevelPermissionPredicate,
): predicate is WorkspaceMemberBoundPredicate =>
  isDefined(predicate.workspaceMemberFieldMetadataId);

export const buildRlsWorkspaceMemberPredicates = (
  rolesPermissions:
    | Record<string, RoleRecordsPermissions>
    | RoleRecordsPermissions[],
): RlsWorkspaceMemberPredicates => {
  const workspaceMemberBoundPredicates: WorkspaceMemberBoundPredicate[] = [];
  const workspaceMemberRelationPredicateByMemberFieldKey = new Map<
    string,
    RowLevelPermissionPredicate
  >();

  for (const { objects } of Object.values(rolesPermissions)) {
    for (const objectRecordsPermissions of Object.values(objects)) {
      for (const {
        predicates,
      } of objectRecordsPermissions?.rowLevelRecordsPermissions ?? []) {
        for (const predicate of predicates) {
          if (!isWorkspaceMemberBoundPredicate(predicate)) {
            continue;
          }

          workspaceMemberBoundPredicates.push(predicate);

          if (isDefined(predicate.workspaceMemberRelationFieldMetadataId)) {
            workspaceMemberRelationPredicateByMemberFieldKey.set(
              buildMemberFieldKey(predicate),
              predicate,
            );
          }
        }
      }
    }
  }

  return {
    bound: workspaceMemberBoundPredicates,
    relation: [...workspaceMemberRelationPredicateByMemberFieldKey.values()],
  };
};
