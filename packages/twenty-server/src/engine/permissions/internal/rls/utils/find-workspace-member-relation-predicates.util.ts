/* @license Enterprise */

import { type RowLevelPermissionPredicate } from 'twenty-shared/types';

import { summarizeRolesRowLevelRules } from 'src/engine/permissions/internal/rls/utils/summarize-roles-row-level-rules.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

export const findWorkspaceMemberRelationPredicates = (
  rolesPermissions: Record<string, RoleRecordsPermissions>,
): RowLevelPermissionPredicate[] =>
  summarizeRolesRowLevelRules(rolesPermissions)
    .workspaceMemberRelationPredicates;
