/* @license Enterprise */

import { summarizeRolesRowLevelRules } from 'src/engine/permissions/internal/rls/utils/summarize-roles-row-level-rules.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

export const isObjectRestrictedByRlsRule = ({
  rolesPermissions,
  objectMetadataId,
}: {
  rolesPermissions: Record<string, RoleRecordsPermissions>;
  objectMetadataId: string;
}): boolean =>
  summarizeRolesRowLevelRules(
    rolesPermissions,
  ).objectMetadataIdsRestrictedByRlsRule.has(objectMetadataId);
