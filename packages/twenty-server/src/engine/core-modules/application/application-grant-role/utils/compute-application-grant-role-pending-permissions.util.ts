import { ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION } from 'src/engine/core-modules/application/application-grant-role/constants/all-objects-switch-by-object-permission-action.constant';
import { GRANT_ROLE_SWITCHES } from 'src/engine/core-modules/application/application-grant-role/constants/grant-role-switches.constant';
import { OBJECT_PERMISSION_ACTIONS } from 'src/engine/core-modules/application/application-grant-role/constants/object-permission-actions.constant';
import { type ObjectPermissionAction } from 'src/engine/core-modules/application/application-grant-role/types/object-permission-action.type';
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
    GRANT_ROLE_SWITCHES.map((roleSwitch) => [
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
        OBJECT_PERMISSION_ACTIONS.map((action) => {
          const isCoveredByPendingSwitch =
            getDeclaredObjectPermission({
              permissions: requestedPermissions,
              objectUniversalIdentifier,
              action,
            }) === null &&
            role[ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION[action]];

          return [
            action,
            !isCoveredByPendingSwitch &&
              getEffectiveObjectPermission({
                permissions: requestedPermissions,
                objectUniversalIdentifier,
                action,
              }) &&
              !getEffectiveObjectPermission({
                permissions: grantPermissions,
                objectUniversalIdentifier,
                action,
              }),
          ];
        }),
      ) as Record<ObjectPermissionAction, boolean>),
    }))
    .filter((objectPermission) =>
      OBJECT_PERMISSION_ACTIONS.some((action) => objectPermission[action]),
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
