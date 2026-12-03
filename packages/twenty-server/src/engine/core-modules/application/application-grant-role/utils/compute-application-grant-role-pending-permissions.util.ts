import { APPLICATION_GRANT_ROLE_SETTINGS_SWITCHES } from 'src/engine/core-modules/application/application-grant-role/constants/application-grant-role-settings-switches.constant';
import { RECORDS_PERMISSION_ACTIONS } from 'src/engine/core-modules/application/application-grant-role/constants/records-permission-actions.constant';
import { type RolePermissionsManifest } from 'src/engine/core-modules/application/application-grant-role/types/role-permissions-manifest.type';
import { getDeclaredObjectRecordsPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-declared-object-records-permission.util';
import { getEffectiveObjectRecordsPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-effective-object-records-permission.util';
import { getObjectsRecordsPermissions } from 'src/engine/core-modules/application/application-grant-role/utils/get-objects-records-permissions.util';

// What the request asks for beyond the grant, on what the application doesn't declare
export const computeApplicationGrantRolePendingPermissions = ({
  requestedPermissions,
  grantPermissions,
  ownObjectUniversalIdentifiers,
}: {
  requestedPermissions: RolePermissionsManifest;
  grantPermissions: RolePermissionsManifest;
  ownObjectUniversalIdentifiers: ReadonlySet<string>;
}): RolePermissionsManifest => {
  const isRecordsSwitchPending = Object.fromEntries(
    RECORDS_PERMISSION_ACTIONS.map((action) => [
      action,
      (requestedPermissions.recordsPermissions[action] ?? false) &&
        !grantPermissions.recordsPermissions[action],
    ]),
  ) as Record<(typeof RECORDS_PERMISSION_ACTIONS)[number], boolean>;

  const objectUniversalIdentifiers = new Set(
    [
      ...getObjectsRecordsPermissions(requestedPermissions),
      ...getObjectsRecordsPermissions(grantPermissions),
    ].map(({ objectUniversalIdentifier }) => objectUniversalIdentifier),
  );

  const objects = [...objectUniversalIdentifiers]
    .filter(
      (objectUniversalIdentifier) =>
        !ownObjectUniversalIdentifiers.has(objectUniversalIdentifier),
    )
    .map((objectUniversalIdentifier) => {
      const pendingActions = RECORDS_PERMISSION_ACTIONS.filter((action) => {
        const isCoveredByPendingSwitch =
          getDeclaredObjectRecordsPermission({
            permissions: requestedPermissions,
            objectUniversalIdentifier,
            action,
          }) === null && isRecordsSwitchPending[action];

        return (
          !isCoveredByPendingSwitch &&
          getEffectiveObjectRecordsPermission({
            permissions: requestedPermissions,
            objectUniversalIdentifier,
            action,
          }) &&
          !getEffectiveObjectRecordsPermission({
            permissions: grantPermissions,
            objectUniversalIdentifier,
            action,
          })
        );
      });

      return {
        objectUniversalIdentifier,
        ...Object.fromEntries(pendingActions.map((action) => [action, true])),
      };
    })
    .filter((object) => Object.keys(object).length > 1);

  return {
    ...(Object.fromEntries(
      APPLICATION_GRANT_ROLE_SETTINGS_SWITCHES.map((settingsSwitch) => [
        settingsSwitch,
        (requestedPermissions[settingsSwitch] ?? false) &&
          !grantPermissions[settingsSwitch],
      ]),
    ) as Record<
      (typeof APPLICATION_GRANT_ROLE_SETTINGS_SWITCHES)[number],
      boolean
    >),
    recordsPermissions: { ...isRecordsSwitchPending, objects },
    permissionFlagUniversalIdentifiers: (
      requestedPermissions.permissionFlagUniversalIdentifiers ?? []
    ).filter(
      (permissionFlagUniversalIdentifier) =>
        !(grantPermissions.permissionFlagUniversalIdentifiers ?? []).includes(
          permissionFlagUniversalIdentifier,
        ),
    ),
  };
};
