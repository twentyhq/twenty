import { ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION } from 'src/engine/core-modules/application/application-grant-role/constants/all-objects-switch-by-object-permission-action.constant';
import { GRANT_ROLE_SWITCHES } from 'src/engine/core-modules/application/application-grant-role/constants/grant-role-switches.constant';
import { OBJECT_PERMISSION_ACTIONS } from 'src/engine/core-modules/application/application-grant-role/constants/object-permission-actions.constant';
import { type ObjectPermissionAction } from 'src/engine/core-modules/application/application-grant-role/types/object-permission-action.type';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { getDeclaredObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-declared-object-permission.util';
import { getEffectiveObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-effective-object-permission.util';

// The request without what is pending: the grant a sync writes while an approval waits.
// With nothing pending, this is the request itself.
export const computeApprovedApplicationGrantRolePermissions = ({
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
        grantPermissions.role[roleSwitch],
    ]),
  ) as GrantRolePermissions['role'];

  const requestedObjectUniversalIdentifiers = new Set(
    requestedPermissions.objectPermissions.map(
      ({ objectMetadataUniversalIdentifier }) =>
        objectMetadataUniversalIdentifier,
    ),
  );

  const objectUniversalIdentifiers = new Set([
    ...requestedObjectUniversalIdentifiers,
    ...grantPermissions.objectPermissions.map(
      ({ objectMetadataUniversalIdentifier }) =>
        objectMetadataUniversalIdentifier,
    ),
    ...ownObjectUniversalIdentifiers,
  ]);

  const objectPermissions = [...objectUniversalIdentifiers].flatMap(
    (objectUniversalIdentifier) => {
      const objectPermission: GrantRolePermissions['objectPermissions'][number] =
        {
          objectMetadataUniversalIdentifier: objectUniversalIdentifier,
          ...(Object.fromEntries(
            OBJECT_PERMISSION_ACTIONS.map((action) => {
              const allObjectsSwitch =
                ALL_OBJECTS_SWITCH_BY_OBJECT_PERMISSION_ACTION[action];
              const question = {
                permissions: requestedPermissions,
                objectUniversalIdentifier,
                action,
              };
              const requestedValue = getDeclaredObjectPermission(question);
              const requestedEffectiveValue =
                getEffectiveObjectPermission(question);

              const approvedValue = ownObjectUniversalIdentifiers.has(
                objectUniversalIdentifier,
              )
                ? requestedEffectiveValue
                : requestedEffectiveValue &&
                  getEffectiveObjectPermission({
                    ...question,
                    permissions: grantPermissions,
                  });

              // Keep the request's own value when it still resolves the same, so nothing pending means an exact copy
              const canKeepRequestedValue =
                approvedValue === requestedEffectiveValue &&
                (requestedValue !== null ||
                  role[allObjectsSwitch] ===
                    requestedPermissions.role[allObjectsSwitch]);

              if (canKeepRequestedValue) {
                return [action, requestedValue];
              }

              return [
                action,
                approvedValue === role[allObjectsSwitch] ? null : approvedValue,
              ];
            }),
          ) as Record<ObjectPermissionAction, boolean | null>),
        };

      const isKept =
        requestedObjectUniversalIdentifiers.has(objectUniversalIdentifier) ||
        OBJECT_PERMISSION_ACTIONS.some(
          (action) => objectPermission[action] !== null,
        );

      return isKept ? [objectPermission] : [];
    },
  );

  return {
    role,
    objectPermissions,
    permissionFlagUniversalIdentifiers:
      requestedPermissions.permissionFlagUniversalIdentifiers.filter(
        (permissionFlagUniversalIdentifier) =>
          grantPermissions.permissionFlagUniversalIdentifiers.includes(
            permissionFlagUniversalIdentifier,
          ),
      ),
  };
};
