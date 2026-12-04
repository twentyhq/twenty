import { isNonEmptyArray } from 'twenty-shared/utils';

import { RECORDS_PERMISSION_BY_OBJECT_PERMISSION_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/records-permission-by-object-permission-column.constant';
import { ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/role-column-by-object-permission-column.constant';
import { ROLE_SETTINGS_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/role-settings-columns.constant';
import { SETTINGS_PERMISSION_BY_ROLE_SETTINGS_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/settings-permission-by-role-settings-column.constant';
import { ROLE_PERMISSION_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/role-permission-columns.constant';
import { OBJECT_PERMISSION_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/object-permission-columns.constant';
import { type ApplicationGrantRolePendingPermissions } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-pending-permissions.type';
import { type ApplicationGrantRolePermissionsComparison } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions-comparison.type';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { compareApplicationGrantRoleObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/compare-application-grant-role-object-permission.util';

type GrantRoleObjectPermission =
  GrantRolePermissions['objectPermissions'][number];

const toObjectUniversalIdentifiers = (permissions: GrantRolePermissions) =>
  permissions.objectPermissions.map(
    ({ objectMetadataUniversalIdentifier }) =>
      objectMetadataUniversalIdentifier,
  );

const hasPendingPermissions = ({
  recordsPermissions,
  settings,
  permissionFlagUniversalIdentifiers,
}: ApplicationGrantRolePendingPermissions) =>
  isNonEmptyArray(recordsPermissions.allRecords) ||
  isNonEmptyArray(recordsPermissions.objects) ||
  isNonEmptyArray(settings) ||
  isNonEmptyArray(permissionFlagUniversalIdentifiers);

// One comparison of the request with the grant gives both what waits for an approval and what a sync
// writes meanwhile, so what is held back is always what is shown as pending
export const computeApplicationGrantRolePermissions = (
  comparison: ApplicationGrantRolePermissionsComparison,
): {
  pendingPermissions: ApplicationGrantRolePendingPermissions | null;
  requestedPermissionsWithoutPending: GrantRolePermissions;
} => {
  const {
    requestedPermissions,
    grantPermissions,
    ownObjectUniversalIdentifiers,
  } = comparison;

  const pendingRole = Object.fromEntries(
    ROLE_PERMISSION_COLUMNS.map((roleColumn) => [
      roleColumn,
      requestedPermissions.role[roleColumn] &&
        !grantPermissions.role[roleColumn],
    ]),
  ) as GrantRolePermissions['role'];

  const roleWithoutPending = Object.fromEntries(
    ROLE_PERMISSION_COLUMNS.map((roleColumn) => [
      roleColumn,
      requestedPermissions.role[roleColumn] && !pendingRole[roleColumn],
    ]),
  ) as GrantRolePermissions['role'];

  const requestedObjectUniversalIdentifiers = new Set(
    toObjectUniversalIdentifiers(requestedPermissions),
  );

  // The grant's and own objects too: a held back role column can leave them needing an explicit value
  const objectUniversalIdentifiers = new Set([
    ...requestedObjectUniversalIdentifiers,
    ...toObjectUniversalIdentifiers(grantPermissions),
    ...ownObjectUniversalIdentifiers,
  ]);

  const pendingObjectsRecordsPermissions: ApplicationGrantRolePendingPermissions['recordsPermissions']['objects'] =
    [];
  const objectPermissionsWithoutPending: GrantRoleObjectPermission[] = [];

  for (const objectUniversalIdentifier of objectUniversalIdentifiers) {
    const { pendingRecordsPermissions, objectPermissionWithoutPending } =
      compareApplicationGrantRoleObjectPermission({
        comparison,
        pendingRole,
        roleWithoutPending,
        objectUniversalIdentifier,
      });

    if (isNonEmptyArray(pendingRecordsPermissions)) {
      pendingObjectsRecordsPermissions.push({
        objectUniversalIdentifier,
        recordsPermissions: pendingRecordsPermissions,
      });
    }

    if (
      requestedObjectUniversalIdentifiers.has(objectUniversalIdentifier) ||
      OBJECT_PERMISSION_COLUMNS.some(
        (objectPermissionColumn) =>
          objectPermissionWithoutPending[objectPermissionColumn] !== null,
      )
    ) {
      objectPermissionsWithoutPending.push(objectPermissionWithoutPending);
    }
  }

  const pendingPermissions: ApplicationGrantRolePendingPermissions = {
    recordsPermissions: {
      allRecords: OBJECT_PERMISSION_COLUMNS.filter(
        (objectPermissionColumn) =>
          pendingRole[
            ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN[objectPermissionColumn]
          ],
      ).map(
        (objectPermissionColumn) =>
          RECORDS_PERMISSION_BY_OBJECT_PERMISSION_COLUMN[
            objectPermissionColumn
          ],
      ),
      objects: pendingObjectsRecordsPermissions,
    },
    settings: ROLE_SETTINGS_COLUMNS.filter(
      (roleSettingsColumn) => pendingRole[roleSettingsColumn],
    ).map(
      (roleSettingsColumn) =>
        SETTINGS_PERMISSION_BY_ROLE_SETTINGS_COLUMN[roleSettingsColumn],
    ),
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
      role: roleWithoutPending,
      objectPermissions: objectPermissionsWithoutPending,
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
