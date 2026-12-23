/* @license Enterprise */

import { canAccessThroughAllRecordsPermission } from 'twenty-shared/utils';

import { type PermissionsObjectAccessRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { getPermissionsPrincipalsLimitingRoleIds } from 'src/engine/permissions/principal/utils/get-permissions-principals-limiting-role-ids.util';

export const areLimitingRolesAccessingAllRecords = ({
  principals,
  metadataMaps,
  flatObjectMetadata,
  operationType,
}: PermissionsObjectAccessRequest): boolean => {
  const limitingObjectRecordsPermissions = [
    ...getPermissionsPrincipalsLimitingRoleIds(principals).map(
      (limitingRoleId) =>
        metadataMaps.rolesPermissions[limitingRoleId]?.objects[
          flatObjectMetadata.id
        ],
    ),
    ...(principals.runtimeLimitingRoles ?? []).map(
      ({ recordsPermissions }) =>
        recordsPermissions.objects[flatObjectMetadata.id],
    ),
  ];

  return limitingObjectRecordsPermissions.every((objectRecordsPermissions) =>
    canAccessThroughAllRecordsPermission({
      objectRecordsPermissions,
      operationType,
    }),
  );
};
