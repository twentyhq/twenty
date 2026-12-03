import { ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/role-column-by-object-permission-column.constant';
import { ROLE_PERMISSION_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/role-permission-columns.constant';
import { OBJECT_PERMISSION_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/object-permission-columns.constant';
import { type ObjectPermissionColumn } from 'src/engine/core-modules/application/application-grant-role/types/object-permission-column.type';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { getDeclaredObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-declared-object-permission.util';
import { getEffectiveObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-effective-object-permission.util';

// What the request asks for beyond the grant, on what the application doesn't declare.
// Same shape as the roles, where each true value waits for an approval.
export const computeApplicationGrantRolePendingPermissions = ({
  requestedPermissions,
  grantPermissions,
  ownObjectUniversalIdentifiers,
}: {
  requestedPermissions: GrantRolePermissions;
  grantPermissions: GrantRolePermissions;
  ownObjectUniversalIdentifiers: ReadonlySet<string>;
}): GrantRolePermissions => {
  const role = Object.fromEntries(
    ROLE_PERMISSION_COLUMNS.map((roleSwitch) => [
      roleSwitch,
      requestedPermissions.role[roleSwitch] &&
        !grantPermissions.role[roleSwitch],
    ]),
  ) as GrantRolePermissions['role'];

  const objectUniversalIdentifiers = new Set(
    [
      ...requestedPermissions.objectPermissions,
      ...grantPermissions.objectPermissions,
    ].map(
      ({ objectMetadataUniversalIdentifier }) =>
        objectMetadataUniversalIdentifier,
    ),
  );

  const objectPermissions = [...objectUniversalIdentifiers]
    .filter(
      (objectUniversalIdentifier) =>
        !ownObjectUniversalIdentifiers.has(objectUniversalIdentifier),
    )
    .map((objectUniversalIdentifier) => ({
      objectMetadataUniversalIdentifier: objectUniversalIdentifier,
      ...(Object.fromEntries(
        OBJECT_PERMISSION_COLUMNS.map((objectPermissionColumn) => {
          const isCoveredByPendingSwitch =
            getDeclaredObjectPermission({
              permissions: requestedPermissions,
              objectUniversalIdentifier,
              objectPermissionColumn,
            }) === null &&
            role[
              ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN[objectPermissionColumn]
            ];

          return [
            objectPermissionColumn,
            !isCoveredByPendingSwitch &&
              getEffectiveObjectPermission({
                permissions: requestedPermissions,
                objectUniversalIdentifier,
                objectPermissionColumn,
              }) &&
              !getEffectiveObjectPermission({
                permissions: grantPermissions,
                objectUniversalIdentifier,
                objectPermissionColumn,
              }),
          ];
        }),
      ) as Record<ObjectPermissionColumn, boolean>),
    }))
    .filter((objectPermission) =>
      OBJECT_PERMISSION_COLUMNS.some(
        (objectPermissionColumn) => objectPermission[objectPermissionColumn],
      ),
    );

  return {
    role,
    objectPermissions,
    permissionFlagUniversalIdentifiers:
      requestedPermissions.permissionFlagUniversalIdentifiers.filter(
        (permissionFlagUniversalIdentifier) =>
          !grantPermissions.permissionFlagUniversalIdentifiers.includes(
            permissionFlagUniversalIdentifier,
          ),
      ),
  };
};
