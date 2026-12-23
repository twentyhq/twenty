import { type ApplicationPermissionGrant } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type ApplicationGrantRolePermissionsComparison } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions-comparison.type';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { compareGrantRolePermissionValue } from 'src/engine/core-modules/application/application-grant-role/utils/compare-grant-role-permission-value.util';

type ApplicationPermissionColumn = Exclude<
  keyof ApplicationPermissionGrant,
  'applicationUniversalIdentifier'
>;

const findApplicationPermission = ({
  permissions,
  applicationUniversalIdentifier,
}: {
  permissions: GrantRolePermissions;
  applicationUniversalIdentifier: string;
}) =>
  permissions.applicationPermissions.find(
    (applicationPermission) =>
      applicationPermission.applicationUniversalIdentifier ===
      applicationUniversalIdentifier,
  );

// A stored entry sets both columns, so a column left to the role-wide value takes it explicitly
export const compareApplicationGrantRoleApplicationPermission = ({
  comparison: {
    requestedPermissions,
    grantPermissions,
    ownApplicationUniversalIdentifier,
  },
  pendingRole,
  roleWithoutPending,
  applicationUniversalIdentifier,
}: {
  comparison: ApplicationGrantRolePermissionsComparison;
  pendingRole: GrantRolePermissions['role'];
  roleWithoutPending: GrantRolePermissions['role'];
  applicationUniversalIdentifier: string;
}): {
  pendingApplicationPermission: Required<ApplicationPermissionGrant>;
  applicationPermissionWithoutPending:
    | Required<ApplicationPermissionGrant>
    | undefined;
} => {
  const requestedApplicationPermission = findApplicationPermission({
    permissions: requestedPermissions,
    applicationUniversalIdentifier,
  });
  const grantApplicationPermission = findApplicationPermission({
    permissions: grantPermissions,
    applicationUniversalIdentifier,
  });

  const compareColumn = (column: ApplicationPermissionColumn) =>
    compareGrantRolePermissionValue({
      requestedValue: requestedApplicationPermission?.[column] ?? null,
      requestedRoleValue: requestedPermissions.role.canAccessAllApplications,
      grantEffectiveValue:
        grantApplicationPermission?.[column] ??
        grantPermissions.role.canAccessAllApplications,
      isOwnedByApplication:
        applicationUniversalIdentifier === ownApplicationUniversalIdentifier,
      isRoleValuePending: pendingRole.canAccessAllApplications,
      roleValueWithoutPending: roleWithoutPending.canAccessAllApplications,
    });

  const accessComparison = compareColumn('canAccessApplication');
  const permissionFlagsComparison = compareColumn(
    'canAccessAllPermissionFlags',
  );

  const isDeclaredWithoutPending =
    isDefined(requestedApplicationPermission) ||
    accessComparison.valueWithoutPending !== null ||
    permissionFlagsComparison.valueWithoutPending !== null;

  return {
    pendingApplicationPermission: {
      applicationUniversalIdentifier,
      canAccessApplication: accessComparison.isPending,
      canAccessAllPermissionFlags: permissionFlagsComparison.isPending,
    },
    applicationPermissionWithoutPending: isDeclaredWithoutPending
      ? {
          applicationUniversalIdentifier,
          canAccessApplication:
            accessComparison.valueWithoutPending ??
            roleWithoutPending.canAccessAllApplications,
          canAccessAllPermissionFlags:
            permissionFlagsComparison.valueWithoutPending ??
            roleWithoutPending.canAccessAllApplications,
        }
      : undefined,
  };
};
