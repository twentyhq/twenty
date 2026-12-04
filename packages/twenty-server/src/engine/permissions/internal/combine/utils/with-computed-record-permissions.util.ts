/* @license Enterprise */

import { type PermissionsMetadataMaps } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { getPermissionsPrincipalsRecordsPermissions } from 'src/engine/permissions/internal/role/utils/get-permissions-principals-records-permissions.util';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

export const withComputedRecordPermissions = <
  TRequest extends {
    principals: PermissionsPrincipalsWithRolesContext;
    metadataMaps: PermissionsMetadataMaps;
  },
>(
  request: TRequest,
): NoInfer<TRequest> & {
  computedRecordPermissions: RoleRecordsPermissions;
} => ({
  ...request,
  computedRecordPermissions: getPermissionsPrincipalsRecordsPermissions({
    principals: request.principals,
    metadataMaps: request.metadataMaps,
  }),
});
