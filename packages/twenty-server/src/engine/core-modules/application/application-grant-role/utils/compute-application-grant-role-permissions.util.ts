import {
  type ApprovedPermissions,
  type ApprovedRecordsPermissions,
} from 'twenty-shared/application';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { RECORDS_PERMISSIONS } from 'src/engine/core-modules/application/application-grant-role/constants/records-permissions.constant';
import { ROLE_SETTINGS_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/role-settings-columns.constant';
import { type ApplicationGrantRolePermissionsComparison } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions-comparison.type';
import {
  type GrantRoleObjectRecordsPermissions,
  type GrantRolePermissions,
} from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { compareApplicationGrantRoleObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/compare-application-grant-role-object-permission.util';

type RoleSettings = Pick<
  GrantRolePermissions,
  (typeof ROLE_SETTINGS_COLUMNS)[number]
>;

const toObjectUniversalIdentifiers = (permissions: GrantRolePermissions) =>
  permissions.recordsPermissions.objects.map(
    ({ objectUniversalIdentifier }) => objectUniversalIdentifier,
  );

const hasPendingRecordsPermissions = (
  recordsPermissions: ApprovedRecordsPermissions,
) =>
  RECORDS_PERMISSIONS.some(
    (recordsPermission) => recordsPermissions[recordsPermission],
  );

const hasPendingPermissions = (pendingPermissions: ApprovedPermissions) =>
  hasPendingRecordsPermissions(pendingPermissions.recordsPermissions) ||
  isNonEmptyArray(pendingPermissions.recordsPermissions.objects) ||
  ROLE_SETTINGS_COLUMNS.some(
    (roleSettingsColumn) => pendingPermissions[roleSettingsColumn],
  ) ||
  isNonEmptyArray(pendingPermissions.permissionFlagUniversalIdentifiers);

export const computeApplicationGrantRolePermissions = (
  comparison: ApplicationGrantRolePermissionsComparison,
): {
  pendingPermissions: ApprovedPermissions | null;
  requestedPermissionsWithoutPending: GrantRolePermissions;
} => {
  const {
    requestedPermissions,
    grantPermissions,
    ownObjectUniversalIdentifiers,
  } = comparison;

  const pendingAllRecords = Object.fromEntries(
    RECORDS_PERMISSIONS.map((recordsPermission) => [
      recordsPermission,
      requestedPermissions.recordsPermissions[recordsPermission] &&
        !grantPermissions.recordsPermissions[recordsPermission],
    ]),
  ) as ApprovedRecordsPermissions;

  const allRecordsWithoutPending = Object.fromEntries(
    RECORDS_PERMISSIONS.map((recordsPermission) => [
      recordsPermission,
      requestedPermissions.recordsPermissions[recordsPermission] &&
        !pendingAllRecords[recordsPermission],
    ]),
  ) as ApprovedRecordsPermissions;

  const pendingSettings = Object.fromEntries(
    ROLE_SETTINGS_COLUMNS.map((roleSettingsColumn) => [
      roleSettingsColumn,
      requestedPermissions[roleSettingsColumn] &&
        !grantPermissions[roleSettingsColumn],
    ]),
  ) as RoleSettings;

  const settingsWithoutPending = Object.fromEntries(
    ROLE_SETTINGS_COLUMNS.map((roleSettingsColumn) => [
      roleSettingsColumn,
      requestedPermissions[roleSettingsColumn] &&
        !pendingSettings[roleSettingsColumn],
    ]),
  ) as RoleSettings;

  const requestedObjectUniversalIdentifiers = new Set(
    toObjectUniversalIdentifiers(requestedPermissions),
  );

  const objectUniversalIdentifiers = new Set([
    ...requestedObjectUniversalIdentifiers,
    ...toObjectUniversalIdentifiers(grantPermissions),
    ...ownObjectUniversalIdentifiers,
  ]);

  const pendingObjectsRecordsPermissions: ApprovedPermissions['recordsPermissions']['objects'] =
    [];
  const objectsRecordsPermissionsWithoutPending: GrantRoleObjectRecordsPermissions[] =
    [];

  for (const objectUniversalIdentifier of objectUniversalIdentifiers) {
    const {
      pendingRecordsPermissions,
      objectRecordsPermissionsWithoutPending,
    } = compareApplicationGrantRoleObjectPermission({
      comparison,
      pendingAllRecords,
      allRecordsWithoutPending,
      objectUniversalIdentifier,
    });

    if (hasPendingRecordsPermissions(pendingRecordsPermissions)) {
      pendingObjectsRecordsPermissions.push({
        objectUniversalIdentifier,
        ...pendingRecordsPermissions,
      });
    }

    if (
      requestedObjectUniversalIdentifiers.has(objectUniversalIdentifier) ||
      RECORDS_PERMISSIONS.some(
        (recordsPermission) =>
          objectRecordsPermissionsWithoutPending[recordsPermission] !== null,
      )
    ) {
      objectsRecordsPermissionsWithoutPending.push(
        objectRecordsPermissionsWithoutPending,
      );
    }
  }

  const pendingPermissions: ApprovedPermissions = {
    recordsPermissions: {
      ...pendingAllRecords,
      objects: pendingObjectsRecordsPermissions,
    },
    ...pendingSettings,
    permissionFlagUniversalIdentifiers:
      requestedPermissions.permissionFlagUniversalIdentifiers.filter(
        (permissionFlagUniversalIdentifier) =>
          !grantPermissions.permissionFlagUniversalIdentifiers.includes(
            permissionFlagUniversalIdentifier,
          ),
      ),
  };

  return {
    pendingPermissions: hasPendingPermissions(pendingPermissions)
      ? pendingPermissions
      : null,
    requestedPermissionsWithoutPending: {
      recordsPermissions: {
        ...allRecordsWithoutPending,
        objects: objectsRecordsPermissionsWithoutPending,
      },
      ...settingsWithoutPending,
      permissionFlagUniversalIdentifiers:
        requestedPermissions.permissionFlagUniversalIdentifiers.filter(
          (permissionFlagUniversalIdentifier) =>
            grantPermissions.permissionFlagUniversalIdentifiers.includes(
              permissionFlagUniversalIdentifier,
            ),
        ),
    },
  };
};
