import { OBJECT_PERMISSION_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/object-permission-columns.constant';
import { ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/role-column-by-object-permission-column.constant';
import { ROLE_PERMISSION_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/role-permission-columns.constant';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { getDeclaredObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-declared-object-permission.util';
import { getEffectiveObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-effective-object-permission.util';

type GrantRoleObjectPermission =
  GrantRolePermissions['objectPermissions'][number];

export const unionGrantRolePermissions = (
  grantPermissions: GrantRolePermissions,
  requestedPermissions: GrantRolePermissions,
): GrantRolePermissions => {
  const role = Object.fromEntries(
    ROLE_PERMISSION_COLUMNS.map((roleColumn) => [
      roleColumn,
      grantPermissions.role[roleColumn] ||
        requestedPermissions.role[roleColumn],
    ]),
  ) as GrantRolePermissions['role'];

  const objectUniversalIdentifiers = new Set(
    [grantPermissions, requestedPermissions].flatMap(({ objectPermissions }) =>
      objectPermissions.map(
        ({ objectMetadataUniversalIdentifier }) =>
          objectMetadataUniversalIdentifier,
      ),
    ),
  );

  const objectPermissions = [...objectUniversalIdentifiers]
    .map((objectUniversalIdentifier) => {
      const objectPermission = {
        objectMetadataUniversalIdentifier: objectUniversalIdentifier,
      } as GrantRoleObjectPermission;

      for (const objectPermissionColumn of OBJECT_PERMISSION_COLUMNS) {
        const lookup = { objectUniversalIdentifier, objectPermissionColumn };
        const value =
          getEffectiveObjectPermission({
            ...lookup,
            permissions: grantPermissions,
          }) ||
          getEffectiveObjectPermission({
            ...lookup,
            permissions: requestedPermissions,
          });

        const switchValue =
          role[ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN[objectPermissionColumn]];

        // A grant row equal to the approved switch folds into it, so Approve leaves no redundant row
        objectPermission[objectPermissionColumn] =
          getDeclaredObjectPermission({
            ...lookup,
            permissions: requestedPermissions,
          }) === null && value === switchValue
            ? null
            : value;
      }

      return objectPermission;
    })
    .filter(
      (objectPermission) =>
        requestedPermissions.objectPermissions.some(
          ({ objectMetadataUniversalIdentifier }) =>
            objectMetadataUniversalIdentifier ===
            objectPermission.objectMetadataUniversalIdentifier,
        ) ||
        OBJECT_PERMISSION_COLUMNS.some(
          (objectPermissionColumn) =>
            objectPermission[objectPermissionColumn] !== null,
        ),
    );

  return {
    role,
    objectPermissions,
    permissionFlagUniversalIdentifiers: [
      ...new Set([
        ...grantPermissions.permissionFlagUniversalIdentifiers,
        ...requestedPermissions.permissionFlagUniversalIdentifiers,
      ]),
    ],
  };
};
