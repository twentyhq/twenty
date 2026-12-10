import { OBJECT_PERMISSION_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/object-permission-columns.constant';
import { ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/role-column-by-object-permission-column.constant';
import { ROLE_PERMISSION_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/role-permission-columns.constant';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { getDeclaredObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-declared-object-permission.util';
import { getEffectiveObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-effective-object-permission.util';

type GrantRoleObjectPermission =
  GrantRolePermissions['objectPermissions'][number];

const isDroppedByApplication = (
  previouslyRequested: boolean,
  requested: boolean,
) => previouslyRequested && !requested;

// Applies only the app's own change between two versions of its request: what it dropped is
// removed, what it added is applied on its own objects only (the rest stays pending), and
// everything else in the grant, the admin's additions included, is left alone.
export const mergeApplicationGrantRolePermissions = ({
  previousRequestedPermissions,
  requestedPermissions,
  grantPermissions,
  ownObjectUniversalIdentifiers,
}: {
  previousRequestedPermissions: GrantRolePermissions;
  requestedPermissions: GrantRolePermissions;
  grantPermissions: GrantRolePermissions;
  ownObjectUniversalIdentifiers: ReadonlySet<string>;
}): GrantRolePermissions => {
  const role = Object.fromEntries(
    ROLE_PERMISSION_COLUMNS.map((roleColumn) => [
      roleColumn,
      grantPermissions.role[roleColumn] &&
        !isDroppedByApplication(
          previousRequestedPermissions.role[roleColumn],
          requestedPermissions.role[roleColumn],
        ),
    ]),
  ) as GrantRolePermissions['role'];

  const objectUniversalIdentifiers = new Set([
    ...[
      previousRequestedPermissions,
      requestedPermissions,
      grantPermissions,
    ].flatMap(({ objectPermissions }) =>
      objectPermissions.map(
        ({ objectMetadataUniversalIdentifier }) =>
          objectMetadataUniversalIdentifier,
      ),
    ),
    ...ownObjectUniversalIdentifiers,
  ]);

  const requestedObjectUniversalIdentifiers = new Set(
    requestedPermissions.objectPermissions.map(
      ({ objectMetadataUniversalIdentifier }) =>
        objectMetadataUniversalIdentifier,
    ),
  );

  const objectPermissions: GrantRoleObjectPermission[] = [];

  for (const objectUniversalIdentifier of objectUniversalIdentifiers) {
    const isOwnObject = ownObjectUniversalIdentifiers.has(
      objectUniversalIdentifier,
    );

    const objectPermission = {
      objectMetadataUniversalIdentifier: objectUniversalIdentifier,
    } as GrantRoleObjectPermission;

    for (const objectPermissionColumn of OBJECT_PERMISSION_COLUMNS) {
      const lookup = { objectUniversalIdentifier, objectPermissionColumn };

      const requestedValue = getEffectiveObjectPermission({
        ...lookup,
        permissions: requestedPermissions,
      });

      const grantDeclaredValue = getDeclaredObjectPermission({
        ...lookup,
        permissions: grantPermissions,
      });

      const isDroppedFromGrant =
        grantDeclaredValue === true &&
        isDroppedByApplication(
          getDeclaredObjectPermission({
            ...lookup,
            permissions: previousRequestedPermissions,
          }) === true,
          requestedValue,
        );

      // A grant row the previous request didn't name is the admin's, even under a dropped switch
      const grantValue =
        grantDeclaredValue === null || isDroppedFromGrant
          ? role[
              ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN[objectPermissionColumn]
            ]
          : grantDeclaredValue;

      const value = grantValue || (isOwnObject && requestedValue);

      const isDeclared =
        (grantDeclaredValue !== null && !isDroppedFromGrant) ||
        getDeclaredObjectPermission({
          ...lookup,
          permissions: requestedPermissions,
        }) !== null;

      objectPermission[objectPermissionColumn] =
        !isDeclared &&
        value ===
          role[ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN[objectPermissionColumn]]
          ? null
          : value;
    }

    if (
      requestedObjectUniversalIdentifiers.has(objectUniversalIdentifier) ||
      OBJECT_PERMISSION_COLUMNS.some(
        (objectPermissionColumn) =>
          objectPermission[objectPermissionColumn] !== null,
      )
    ) {
      objectPermissions.push(objectPermission);
    }
  }

  return {
    role,
    objectPermissions,
    permissionFlagUniversalIdentifiers:
      grantPermissions.permissionFlagUniversalIdentifiers.filter(
        (permissionFlagUniversalIdentifier) =>
          !isDroppedByApplication(
            previousRequestedPermissions.permissionFlagUniversalIdentifiers.includes(
              permissionFlagUniversalIdentifier,
            ),
            requestedPermissions.permissionFlagUniversalIdentifiers.includes(
              permissionFlagUniversalIdentifier,
            ),
          ),
      ),
  };
};
