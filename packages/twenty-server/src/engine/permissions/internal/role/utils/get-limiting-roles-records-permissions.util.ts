/* @license Enterprise */

import { type PermissionsObjectAccessRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { getPermissionsPrincipalsLimitingRoleIds } from 'src/engine/permissions/principal/utils/get-permissions-principals-limiting-role-ids.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

export const getLimitingRolesRecordsPermissions = ({
  principals,
  metadataMaps,
}: Pick<PermissionsObjectAccessRequest, 'principals' | 'metadataMaps'>): (
  | RoleRecordsPermissions
  | undefined
)[] => [
  ...getPermissionsPrincipalsLimitingRoleIds(principals).map(
    (limitingRoleId) => metadataMaps.rolesPermissions[limitingRoleId],
  ),
  ...(principals.runtimeLimitingRoles ?? []).map(
    ({ recordsPermissions }) => recordsPermissions,
  ),
];
