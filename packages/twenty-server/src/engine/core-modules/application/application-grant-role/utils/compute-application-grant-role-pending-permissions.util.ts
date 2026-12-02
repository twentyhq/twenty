import { ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION } from 'src/engine/core-modules/application/application-grant-role/constants/all-objects-switch-by-object-permission-action.constant';
import { APPLICATION_GRANT_ROLE_SWITCHES } from 'src/engine/core-modules/application/application-grant-role/constants/application-grant-role-switches.constant';
import { OBJECT_PERMISSION_ACTIONS } from 'src/engine/core-modules/application/application-grant-role/constants/object-permission-actions.constant';
import {
  type ApplicationGrantRolePendingPermissions,
  type ApplicationGrantRolePermissions,
} from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions.type';
import {
  getEffectiveObjectPermission,
  getExplicitObjectPermission,
} from 'src/engine/core-modules/application/application-grant-role/utils/get-effective-object-permission.util';

// What the request asks for beyond the grant, on what the application doesn't declare
export const computeApplicationGrantRolePendingPermissions = ({
  requestedPermissions,
  grantPermissions,
  ownObjectUniversalIdentifiers,
}: {
  requestedPermissions: ApplicationGrantRolePermissions;
  grantPermissions: ApplicationGrantRolePermissions;
  ownObjectUniversalIdentifiers: ReadonlySet<string>;
}): ApplicationGrantRolePendingPermissions => {
  const pendingSwitches = APPLICATION_GRANT_ROLE_SWITCHES.filter(
    (roleSwitch) =>
      requestedPermissions.switches[roleSwitch] &&
      !grantPermissions.switches[roleSwitch],
  );

  const objectUniversalIdentifiers = new Set([
    ...Object.keys(
      requestedPermissions.objectPermissionByObjectUniversalIdentifier,
    ),
    ...Object.keys(
      grantPermissions.objectPermissionByObjectUniversalIdentifier,
    ),
  ]);

  const objectPermissions = [...objectUniversalIdentifiers]
    .filter(
      (objectUniversalIdentifier) =>
        !ownObjectUniversalIdentifiers.has(objectUniversalIdentifier),
    )
    .map((objectUniversalIdentifier) => ({
      objectUniversalIdentifier,
      actions: OBJECT_PERMISSION_ACTIONS.filter((action) => {
        const isCoveredByPendingSwitch =
          getExplicitObjectPermission({
            permissions: requestedPermissions,
            objectUniversalIdentifier,
            action,
          }) === null &&
          pendingSwitches.includes(
            ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION[action],
          );

        return (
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
          })
        );
      }),
    }))
    .filter(({ actions }) => actions.length > 0);

  return {
    switches: pendingSwitches,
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
