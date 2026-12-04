/* @license Enterprise */

import { type RowLevelPermissionPredicate } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import {
  type RolesRowLevelRulesSummary,
  type WorkspaceMemberBoundPredicate,
} from 'src/engine/permissions/internal/rls/types/roles-row-level-rules-summary.type';
import { buildMemberFieldKey } from 'src/engine/permissions/internal/rls/utils/build-member-field-key.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

const summaryByRolesPermissions = new WeakMap<
  Record<string, RoleRecordsPermissions>,
  RolesRowLevelRulesSummary
>();

const isWorkspaceMemberBoundPredicate = (
  predicate: RowLevelPermissionPredicate,
): predicate is WorkspaceMemberBoundPredicate =>
  isDefined(predicate.workspaceMemberFieldMetadataId);

const buildRolesRowLevelRulesSummary = (
  rolesPermissions: Record<string, RoleRecordsPermissions>,
): RolesRowLevelRulesSummary => {
  const workspaceMemberBoundPredicates: WorkspaceMemberBoundPredicate[] = [];
  const workspaceMemberRelationPredicateByMemberFieldKey = new Map<
    string,
    RowLevelPermissionPredicate
  >();
  const objectMetadataIdsRestrictedByRlsRule = new Set<string>();

  for (const { objects } of Object.values(rolesPermissions)) {
    for (const [objectMetadataId, objectRecordsPermissions] of Object.entries(
      objects,
    )) {
      const rowLevelRecordsPermissions =
        objectRecordsPermissions?.rowLevelRecordsPermissions;

      if (!isDefined(rowLevelRecordsPermissions)) {
        continue;
      }

      objectMetadataIdsRestrictedByRlsRule.add(objectMetadataId);

      for (const { predicates } of rowLevelRecordsPermissions) {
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
    workspaceMemberBoundPredicates,
    workspaceMemberRelationPredicates: [
      ...workspaceMemberRelationPredicateByMemberFieldKey.values(),
    ],
    objectMetadataIdsRestrictedByRlsRule,
  };
};

export const summarizeRolesRowLevelRules = (
  rolesPermissions: Record<string, RoleRecordsPermissions>,
): RolesRowLevelRulesSummary => {
  const cachedSummary = summaryByRolesPermissions.get(rolesPermissions);

  if (isDefined(cachedSummary)) {
    return cachedSummary;
  }

  const summary = buildRolesRowLevelRulesSummary(rolesPermissions);

  summaryByRolesPermissions.set(rolesPermissions, summary);

  return summary;
};
