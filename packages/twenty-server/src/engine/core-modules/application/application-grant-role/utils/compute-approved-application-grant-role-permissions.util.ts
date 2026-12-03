import { type ObjectRecordsPermissionsManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { APPLICATION_GRANT_ROLE_SETTINGS_SWITCHES } from 'src/engine/core-modules/application/application-grant-role/constants/application-grant-role-settings-switches.constant';
import { RECORDS_PERMISSION_ACTIONS } from 'src/engine/core-modules/application/application-grant-role/constants/records-permission-actions.constant';
import { type RolePermissionsManifest } from 'src/engine/core-modules/application/application-grant-role/types/role-permissions-manifest.type';
import { getDeclaredObjectRecordsPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-declared-object-records-permission.util';
import { getEffectiveObjectRecordsPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-effective-object-records-permission.util';
import { getObjectsRecordsPermissions } from 'src/engine/core-modules/application/application-grant-role/utils/get-objects-records-permissions.util';

// The request without what is pending: the grant a sync writes while an approval waits.
// With nothing pending, this is the request itself.
export const computeApprovedApplicationGrantRolePermissions = ({
  requestedPermissions,
  grantPermissions,
  ownObjectUniversalIdentifiers,
}: {
  requestedPermissions: RolePermissionsManifest;
  grantPermissions: RolePermissionsManifest;
  ownObjectUniversalIdentifiers: ReadonlySet<string>;
}): RolePermissionsManifest => {
  const approvedRecordsSwitches = Object.fromEntries(
    RECORDS_PERMISSION_ACTIONS.map((action) => [
      action,
      (requestedPermissions.recordsPermissions[action] ?? false) &&
        (grantPermissions.recordsPermissions[action] ?? false),
    ]),
  ) as Record<(typeof RECORDS_PERMISSION_ACTIONS)[number], boolean>;

  const requestedObjectUniversalIdentifiers = new Set(
    getObjectsRecordsPermissions(requestedPermissions).map(
      ({ objectUniversalIdentifier }) => objectUniversalIdentifier,
    ),
  );

  const objectUniversalIdentifiers = new Set([
    ...requestedObjectUniversalIdentifiers,
    ...getObjectsRecordsPermissions(grantPermissions).map(
      ({ objectUniversalIdentifier }) => objectUniversalIdentifier,
    ),
    ...ownObjectUniversalIdentifiers,
  ]);

  const objects = [...objectUniversalIdentifiers].flatMap(
    (objectUniversalIdentifier): ObjectRecordsPermissionsManifest[] => {
      const approvedActions = RECORDS_PERMISSION_ACTIONS.flatMap((action) => {
        const requestedValue = getDeclaredObjectRecordsPermission({
          permissions: requestedPermissions,
          objectUniversalIdentifier,
          action,
        });
        const requestedEffectiveValue = getEffectiveObjectRecordsPermission({
          permissions: requestedPermissions,
          objectUniversalIdentifier,
          action,
        });

        const approvedValue = ownObjectUniversalIdentifiers.has(
          objectUniversalIdentifier,
        )
          ? requestedEffectiveValue
          : requestedEffectiveValue &&
            getEffectiveObjectRecordsPermission({
              permissions: grantPermissions,
              objectUniversalIdentifier,
              action,
            });

        // Keep the request's own value when it still resolves the same, so nothing pending means an exact copy
        const canKeepRequestedValue =
          approvedValue === requestedEffectiveValue &&
          (requestedValue !== null ||
            approvedRecordsSwitches[action] ===
              (requestedPermissions.recordsPermissions[action] ?? false));

        const value = canKeepRequestedValue
          ? requestedValue
          : approvedValue === approvedRecordsSwitches[action]
            ? null
            : approvedValue;

        return isDefined(value) ? [[action, value] as const] : [];
      });

      const isKept =
        requestedObjectUniversalIdentifiers.has(objectUniversalIdentifier) ||
        approvedActions.length > 0;

      return isKept
        ? [
            {
              objectUniversalIdentifier,
              ...Object.fromEntries(approvedActions),
            },
          ]
        : [];
    },
  );

  return {
    ...(Object.fromEntries(
      APPLICATION_GRANT_ROLE_SETTINGS_SWITCHES.map((settingsSwitch) => [
        settingsSwitch,
        requestedPermissions[settingsSwitch] &&
          grantPermissions[settingsSwitch],
      ]),
    ) as Record<
      (typeof APPLICATION_GRANT_ROLE_SETTINGS_SWITCHES)[number],
      boolean
    >),
    recordsPermissions: { ...approvedRecordsSwitches, objects },
    permissionFlagUniversalIdentifiers: (
      requestedPermissions.permissionFlagUniversalIdentifiers ?? []
    ).filter((permissionFlagUniversalIdentifier) =>
      (grantPermissions.permissionFlagUniversalIdentifiers ?? []).includes(
        permissionFlagUniversalIdentifier,
      ),
    ),
  };
};
