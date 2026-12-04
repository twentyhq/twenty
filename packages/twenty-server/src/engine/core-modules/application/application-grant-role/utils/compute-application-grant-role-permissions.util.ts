import { isNonEmptyArray } from 'twenty-shared/utils';

import { ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/role-column-by-object-permission-column.constant';
import { ROLE_PERMISSION_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/role-permission-columns.constant';
import { OBJECT_PERMISSION_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/object-permission-columns.constant';
import { type ObjectPermissionColumn } from 'src/engine/core-modules/application/application-grant-role/types/object-permission-column.type';
import { type ApplicationGrantRolePermissionsComparison } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions-comparison.type';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { getDeclaredObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-declared-object-permission.util';
import { getEffectiveObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-effective-object-permission.util';

type GrantRoleObjectPermission =
  GrantRolePermissions['objectPermissions'][number];

type ObjectPermissionColumnComparison = {
  isPending: boolean;
  valueWithoutPending: boolean | null;
};

const toObjectUniversalIdentifiers = (permissions: GrantRolePermissions) =>
  permissions.objectPermissions.map(
    ({ objectMetadataUniversalIdentifier }) =>
      objectMetadataUniversalIdentifier,
  );

const compareObjectPermissionColumn = ({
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
}): ObjectPermissionColumnComparison => {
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

const hasPendingPermissions = (pendingPermissions: GrantRolePermissions) =>
  Object.values(pendingPermissions.role).some(Boolean) ||
  isNonEmptyArray(pendingPermissions.objectPermissions) ||
  isNonEmptyArray(pendingPermissions.permissionFlagUniversalIdentifiers);

// One comparison of the request with the grant gives both what waits for an approval and what a sync
// writes meanwhile, so what is held back is always what is shown as pending
export const computeApplicationGrantRolePermissions = (
  comparison: ApplicationGrantRolePermissionsComparison,
): {
  pendingPermissions: GrantRolePermissions | null;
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

  const pendingObjectPermissions: GrantRoleObjectPermission[] = [];
  const objectPermissionsWithoutPending: GrantRoleObjectPermission[] = [];

  for (const objectUniversalIdentifier of objectUniversalIdentifiers) {
    const columnComparisons = Object.fromEntries(
      OBJECT_PERMISSION_COLUMNS.map((objectPermissionColumn) => [
        objectPermissionColumn,
        compareObjectPermissionColumn({
          comparison,
          pendingRole,
          roleWithoutPending,
          objectUniversalIdentifier,
          objectPermissionColumn,
        }),
      ]),
    ) as Record<ObjectPermissionColumn, ObjectPermissionColumnComparison>;

    const pendingObjectPermission: GrantRoleObjectPermission = {
      objectMetadataUniversalIdentifier: objectUniversalIdentifier,
      canReadObjectRecords: columnComparisons.canReadObjectRecords.isPending,
      canCreateObjectRecords:
        columnComparisons.canCreateObjectRecords.isPending,
      canUpdateObjectRecords:
        columnComparisons.canUpdateObjectRecords.isPending,
      canSoftDeleteObjectRecords:
        columnComparisons.canSoftDeleteObjectRecords.isPending,
      canDestroyObjectRecords:
        columnComparisons.canDestroyObjectRecords.isPending,
    };

    const objectPermissionWithoutPending: GrantRoleObjectPermission = {
      objectMetadataUniversalIdentifier: objectUniversalIdentifier,
      canReadObjectRecords:
        columnComparisons.canReadObjectRecords.valueWithoutPending,
      canCreateObjectRecords:
        columnComparisons.canCreateObjectRecords.valueWithoutPending,
      canUpdateObjectRecords:
        columnComparisons.canUpdateObjectRecords.valueWithoutPending,
      canSoftDeleteObjectRecords:
        columnComparisons.canSoftDeleteObjectRecords.valueWithoutPending,
      canDestroyObjectRecords:
        columnComparisons.canDestroyObjectRecords.valueWithoutPending,
    };

    if (
      OBJECT_PERMISSION_COLUMNS.some(
        (objectPermissionColumn) =>
          pendingObjectPermission[objectPermissionColumn],
      )
    ) {
      pendingObjectPermissions.push(pendingObjectPermission);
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

  const pendingPermissions: GrantRolePermissions = {
    role: pendingRole,
    objectPermissions: pendingObjectPermissions,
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
