/* @license Enterprise */

import { type WorkspaceMemberBoundPredicate } from 'src/engine/permissions/internal/rls/types/roles-row-level-rules-summary.type';
import { summarizeRolesRowLevelRules } from 'src/engine/permissions/internal/rls/utils/summarize-roles-row-level-rules.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

export const findWorkspaceMemberBoundPredicates = (
  rolesPermissions: Record<string, RoleRecordsPermissions>,
): WorkspaceMemberBoundPredicate[] =>
  summarizeRolesRowLevelRules(rolesPermissions).workspaceMemberBoundPredicates;
