import { ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION } from 'src/engine/core-modules/application/application-grant-role/constants/all-objects-switch-by-object-permission-action.constant';
import { APPLICATION_GRANT_ROLE_SWITCHES } from 'src/engine/core-modules/application/application-grant-role/constants/application-grant-role-switches.constant';
import { OBJECT_PERMISSION_ACTIONS } from 'src/engine/core-modules/application/application-grant-role/constants/object-permission-actions.constant';
import {
  type ApplicationGrantRoleObjectPermission,
  type ApplicationGrantRolePermissions,
} from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions.type';
import {
  getEffectiveObjectPermission,
  getExplicitObjectPermission,
} from 'src/engine/core-modules/application/application-grant-role/utils/get-effective-object-permission.util';

// The request without what is pending: the grant a sync writes while an approval waits.
// With nothing pending, this is the request itself.
export const computeApprovedApplicationGrantRolePermissions = ({
  requestedPermissions,
  grantPermissions,
  ownObjectUniversalIdentifiers,
}: {
  requestedPermissions: ApplicationGrantRolePermissions;
  grantPermissions: ApplicationGrantRolePermissions;
  ownObjectUniversalIdentifiers: ReadonlySet<string>;
}): ApplicationGrantRolePermissions => {
  const switches = Object.fromEntries(
    APPLICATION_GRANT_ROLE_SWITCHES.map((roleSwitch) => [
      roleSwitch,
      requestedPermissions.switches[roleSwitch] &&
        grantPermissions.switches[roleSwitch],
    ]),
  ) as ApplicationGrantRolePermissions['switches'];

  const requestedObjectUniversalIdentifiers = new Set(
    Object.keys(
      requestedPermissions.objectPermissionByObjectUniversalIdentifier,
    ),
  );

  const objectUniversalIdentifiers = new Set([
    ...requestedObjectUniversalIdentifiers,
    ...Object.keys(
      grantPermissions.objectPermissionByObjectUniversalIdentifier,
    ),
    ...ownObjectUniversalIdentifiers,
  ]);

  const objectPermissionEntries = [...objectUniversalIdentifiers].flatMap(
    (objectUniversalIdentifier) => {
      const objectPermission = Object.fromEntries(
        OBJECT_PERMISSION_ACTIONS.map((action) => {
          const allObjectsSwitch =
            ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION[action];
          const requestedValue = getExplicitObjectPermission({
            permissions: requestedPermissions,
            objectUniversalIdentifier,
            action,
          });
          const requestedEffectiveValue = getEffectiveObjectPermission({
            permissions: requestedPermissions,
            objectUniversalIdentifier,
            action,
          });

          const approvedValue = ownObjectUniversalIdentifiers.has(
            objectUniversalIdentifier,
          )
            ? requestedEffectiveValue
            : requestedEffectiveValue &&
              getEffectiveObjectPermission({
                permissions: grantPermissions,
                objectUniversalIdentifier,
                action,
              });

          // Keep the request's own value when it still resolves the same, so nothing pending means an exact copy
          const canKeepRequestedValue =
            approvedValue === requestedEffectiveValue &&
            (requestedValue !== null ||
              switches[allObjectsSwitch] ===
                requestedPermissions.switches[allObjectsSwitch]);

          if (canKeepRequestedValue) {
            return [action, requestedValue];
          }

          return [
            action,
            approvedValue === switches[allObjectsSwitch] ? null : approvedValue,
          ];
        }),
      ) as ApplicationGrantRoleObjectPermission;

      const isKept =
        requestedObjectUniversalIdentifiers.has(objectUniversalIdentifier) ||
        Object.values(objectPermission).some((value) => value !== null);

      return isKept ? [[objectUniversalIdentifier, objectPermission]] : [];
    },
  );

  return {
    switches,
    objectPermissionByObjectUniversalIdentifier: Object.fromEntries(
      objectPermissionEntries,
    ),
    permissionFlagUniversalIdentifiers:
      requestedPermissions.permissionFlagUniversalIdentifiers.filter(
        (permissionFlagUniversalIdentifier) =>
          grantPermissions.permissionFlagUniversalIdentifiers.includes(
            permissionFlagUniversalIdentifier,
          ),
      ),
  };
};
