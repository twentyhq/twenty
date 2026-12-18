/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type PermissionsObjectAccessRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { getPermissionsPrincipalsRoleIds } from 'src/engine/permissions/internal/principal/utils/get-permissions-principals-role-ids.util';
import { getPermissionsPrincipalsRecordsPermissions } from 'src/engine/permissions/internal/role/utils/get-permissions-principals-records-permissions.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

// Roles combine object by object: a change on one object leaves the others as computed
export const recomputePermissionsPrincipalsRecordsPermissionsOnObject = ({
  principals,
  metadataMaps,
  computedRecordPermissions,
  objectMetadataId,
}: Pick<
  PermissionsObjectAccessRequest,
  'principals' | 'metadataMaps' | 'computedRecordPermissions'
> & {
  objectMetadataId: string;
}): RoleRecordsPermissions => {
  const objectRolesPermissions = Object.fromEntries(
    getPermissionsPrincipalsRoleIds(principals).flatMap((roleId) => {
      const roleRecordsPermissions = metadataMaps.rolesPermissions[roleId];

      if (!isDefined(roleRecordsPermissions)) {
        return [];
      }

      const objectRecordsPermissions =
        roleRecordsPermissions.objects[objectMetadataId];
      const objects = isDefined(objectRecordsPermissions)
        ? { [objectMetadataId]: objectRecordsPermissions }
        : {};

      return [[roleId, { ...roleRecordsPermissions, objects }]];
    }),
  );
  const objectRecordsPermissions = getPermissionsPrincipalsRecordsPermissions({
    principals,
    metadataMaps: { ...metadataMaps, rolesPermissions: objectRolesPermissions },
  }).objects[objectMetadataId];

  if (!isDefined(objectRecordsPermissions)) {
    return computedRecordPermissions;
  }

  return {
    ...computedRecordPermissions,
    objects: {
      ...computedRecordPermissions.objects,
      [objectMetadataId]: objectRecordsPermissions,
    },
  };
};
