import { ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/role-column-by-object-permission-column.constant';
import { type ApplicationGrantRoleObjectPermissionColumnComparison } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-object-permission-column-comparison.type';
import { type ApplicationGrantRolePermissionsComparison } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions-comparison.type';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { type ObjectPermissionColumn } from 'src/engine/core-modules/application/application-grant-role/types/object-permission-column.type';
import { getDeclaredObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-declared-object-permission.util';
import { getEffectiveObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-effective-object-permission.util';

// Whether one column of one object waits for an approval, and what the grant holds for it meanwhile
export const compareApplicationGrantRoleObjectPermissionColumn = ({
  comparison: {
    requestedPermissions,
    grantPermissions,
    ownObjectUniversalIdentifiers,
  },
  pendingRole,
  roleWithoutPending,
  objectUniversalIdentifier,
  objectPermissionColumn,
}: {
  comparison: ApplicationGrantRolePermissionsComparison;
  pendingRole: GrantRolePermissions['role'];
  roleWithoutPending: GrantRolePermissions['role'];
  objectUniversalIdentifier: string;
  objectPermissionColumn: ObjectPermissionColumn;
}): ApplicationGrantRoleObjectPermissionColumnComparison => {
  const lookup = { objectUniversalIdentifier, objectPermissionColumn };
  const roleColumn =
    ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN[objectPermissionColumn];

  const requestedValue = getDeclaredObjectPermission({
    ...lookup,
    permissions: requestedPermissions,
  });
  const requestedEffectiveValue = getEffectiveObjectPermission({
    ...lookup,
    permissions: requestedPermissions,
  });

  const exceedsGrant =
    !ownObjectUniversalIdentifiers.has(objectUniversalIdentifier) &&
    requestedEffectiveValue &&
    !getEffectiveObjectPermission({ ...lookup, permissions: grantPermissions });

  // An unset value under a pending role column is already shown through that role column
  const isCoveredByPendingRoleColumn =
    requestedValue === null && pendingRole[roleColumn];

  // Keep the request's own value when nothing is held back, so nothing pending means an exact copy
  const canKeepRequestedValue =
    !exceedsGrant && (requestedValue !== null || !pendingRole[roleColumn]);

  const effectiveValueWithoutPending = requestedEffectiveValue && !exceedsGrant;

  return {
    isPending: exceedsGrant && !isCoveredByPendingRoleColumn,
    valueWithoutPending: canKeepRequestedValue
      ? requestedValue
      : effectiveValueWithoutPending === roleWithoutPending[roleColumn]
        ? null
        : effectiveValueWithoutPending,
  };
};
