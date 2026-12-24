import {
  type ApprovedPermissions,
  type ApprovedRecordsPermissions,
} from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { RECORDS_PERMISSION_BY_OBJECT_PERMISSION_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/records-permission-by-object-permission-column.constant';
import { ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/role-column-by-object-permission-column.constant';
import { ROLE_SETTINGS_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/role-settings-columns.constant';
import { ROLE_PERMISSION_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/role-permission-columns.constant';
import { OBJECT_PERMISSION_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/object-permission-columns.constant';
import { type ApplicationGrantRolePermissionsComparison } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions-comparison.type';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { compareApplicationGrantRoleApplicationPermission } from 'src/engine/core-modules/application/application-grant-role/utils/compare-application-grant-role-application-permission.util';
import { compareApplicationGrantRoleObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/compare-application-grant-role-object-permission.util';

type GrantRoleObjectPermission =
  GrantRolePermissions['objectPermissions'][number];

const toObjectUniversalIdentifiers = (permissions: GrantRolePermissions) =>
  permissions.objectPermissions.map(
    ({ objectMetadataUniversalIdentifier }) =>
      objectMetadataUniversalIdentifier,
  );

const toApplicationUniversalIdentifiers = (permissions: GrantRolePermissions) =>
  permissions.applicationPermissions.map(
    ({ applicationUniversalIdentifier }) => applicationUniversalIdentifier,
  );

const hasPendingRecordsPermissions = (
  recordsPermissions: ApprovedRecordsPermissions,
) =>
  OBJECT_PERMISSION_COLUMNS.some(
    (objectPermissionColumn) =>
      recordsPermissions[
        RECORDS_PERMISSION_BY_OBJECT_PERMISSION_COLUMN[objectPermissionColumn]
      ],
  );

const hasPendingPermissions = (pendingPermissions: ApprovedPermissions) =>
  hasPendingRecordsPermissions(pendingPermissions.recordsPermissions) ||
  isNonEmptyArray(pendingPermissions.recordsPermissions.objects) ||
  ROLE_SETTINGS_COLUMNS.some(
    (roleSettingsColumn) => pendingPermissions[roleSettingsColumn],
  ) ||
  isNonEmptyArray(pendingPermissions.applicationPermissions) ||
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

  const objectUniversalIdentifiers = new Set([
    ...requestedObjectUniversalIdentifiers,
    ...toObjectUniversalIdentifiers(grantPermissions),
    ...ownObjectUniversalIdentifiers,
  ]);

  const pendingObjectsRecordsPermissions: ApprovedPermissions['recordsPermissions']['objects'] =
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

    if (hasPendingRecordsPermissions(pendingRecordsPermissions)) {
      pendingObjectsRecordsPermissions.push({
        objectUniversalIdentifier,
        ...pendingRecordsPermissions,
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

  const pendingApplicationPermissions: ApprovedPermissions['applicationPermissions'] =
    [];
  const applicationPermissionsWithoutPending: GrantRolePermissions['applicationPermissions'] =
    [];

  for (const applicationUniversalIdentifier of new Set([
    ...toApplicationUniversalIdentifiers(requestedPermissions),
    ...toApplicationUniversalIdentifiers(grantPermissions),
  ])) {
    const {
      pendingApplicationPermission,
      applicationPermissionWithoutPending,
    } = compareApplicationGrantRoleApplicationPermission({
      comparison,
      pendingRole,
      roleWithoutPending,
      applicationUniversalIdentifier,
    });

    if (
      pendingApplicationPermission.canAccessApplication ||
      pendingApplicationPermission.canAccessAllPermissionFlags
    ) {
      pendingApplicationPermissions.push(pendingApplicationPermission);
    }

    if (isDefined(applicationPermissionWithoutPending)) {
      applicationPermissionsWithoutPending.push(
        applicationPermissionWithoutPending,
      );
    }
  }

  const pendingPermissions: ApprovedPermissions = {
    recordsPermissions: {
      ...(Object.fromEntries(
        OBJECT_PERMISSION_COLUMNS.map((objectPermissionColumn) => [
          RECORDS_PERMISSION_BY_OBJECT_PERMISSION_COLUMN[
            objectPermissionColumn
          ],
          pendingRole[
            ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN[objectPermissionColumn]
          ],
        ]),
      ) as ApprovedRecordsPermissions),
      objects: pendingObjectsRecordsPermissions,
    },
    canUpdateAllSettings: pendingRole.canUpdateAllSettings,
    canAccessAllTools: pendingRole.canAccessAllTools,
    canAccessAllAgentChatChannels: pendingRole.canAccessAllAgentChatChannels,
    canAccessAllApplications: pendingRole.canAccessAllApplications,
    applicationPermissions: pendingApplicationPermissions,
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
      applicationPermissions: applicationPermissionsWithoutPending,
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
