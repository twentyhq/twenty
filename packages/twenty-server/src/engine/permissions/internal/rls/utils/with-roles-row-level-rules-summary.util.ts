/* @license Enterprise */

import { type RolesRowLevelRulesSummary } from 'src/engine/permissions/internal/rls/types/roles-row-level-rules-summary.type';
import { buildRolesRowLevelRulesSummary } from 'src/engine/permissions/internal/rls/utils/build-roles-row-level-rules-summary.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

export const withRolesRowLevelRulesSummary = <
  TMetadataMaps extends {
    rolesPermissions: Record<string, RoleRecordsPermissions>;
  },
>(
  metadataMaps: TMetadataMaps,
): TMetadataMaps & {
  rolesRowLevelRulesSummary: RolesRowLevelRulesSummary;
} => ({
  ...metadataMaps,
  rolesRowLevelRulesSummary: buildRolesRowLevelRulesSummary(
    metadataMaps.rolesPermissions,
  ),
});
