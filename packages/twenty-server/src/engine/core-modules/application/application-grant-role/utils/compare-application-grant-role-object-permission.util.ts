import { RECORDS_PERMISSION_BY_OBJECT_PERMISSION_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/records-permission-by-object-permission-column.constant';
import { ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/role-column-by-object-permission-column.constant';
import { type ApplicationGrantRoleObjectPermissionComparison } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-object-permission-comparison.type';
import { type ApplicationGrantRolePermissionsComparison } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions-comparison.type';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { type ObjectPermissionColumn } from 'src/engine/core-modules/application/application-grant-role/types/object-permission-column.type';
import { getDeclaredObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-declared-object-permission.util';
import { getEffectiveObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-effective-object-permission.util';

type ObjectPermissionColumnComparison = {
  isPending: boolean;
  valueWithoutPending: boolean | null;
};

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

// What one object's records permissions wait for an approval, and what the grant holds for the object meanwhile
export const compareApplicationGrantRoleObjectPermission = ({
  comparison,
  pendingRole,
  roleWithoutPending,
  objectUniversalIdentifier,
}: {
  comparison: ApplicationGrantRolePermissionsComparison;
  pendingRole: GrantRolePermissions['role'];
  roleWithoutPending: GrantRolePermissions['role'];
  objectUniversalIdentifier: string;
}): ApplicationGrantRoleObjectPermissionComparison => {
  const objectLookup = {
    comparison,
    pendingRole,
    roleWithoutPending,
    objectUniversalIdentifier,
  };

  const readComparison = compareObjectPermissionColumn({
    ...objectLookup,
    objectPermissionColumn: 'canReadObjectRecords',
  });
  const createComparison = compareObjectPermissionColumn({
    ...objectLookup,
    objectPermissionColumn: 'canCreateObjectRecords',
  });
  const updateComparison = compareObjectPermissionColumn({
    ...objectLookup,
    objectPermissionColumn: 'canUpdateObjectRecords',
  });
  const softDeleteComparison = compareObjectPermissionColumn({
    ...objectLookup,
    objectPermissionColumn: 'canSoftDeleteObjectRecords',
  });
  const destroyComparison = compareObjectPermissionColumn({
    ...objectLookup,
    objectPermissionColumn: 'canDestroyObjectRecords',
  });

  const pendingRecordsPermissions = [
    {
      recordsPermission:
        RECORDS_PERMISSION_BY_OBJECT_PERMISSION_COLUMN.canReadObjectRecords,
      isPending: readComparison.isPending,
    },
    {
      recordsPermission:
        RECORDS_PERMISSION_BY_OBJECT_PERMISSION_COLUMN.canCreateObjectRecords,
      isPending: createComparison.isPending,
    },
    {
      recordsPermission:
        RECORDS_PERMISSION_BY_OBJECT_PERMISSION_COLUMN.canUpdateObjectRecords,
      isPending: updateComparison.isPending,
    },
    {
      recordsPermission:
        RECORDS_PERMISSION_BY_OBJECT_PERMISSION_COLUMN.canSoftDeleteObjectRecords,
      isPending: softDeleteComparison.isPending,
    },
    {
      recordsPermission:
        RECORDS_PERMISSION_BY_OBJECT_PERMISSION_COLUMN.canDestroyObjectRecords,
      isPending: destroyComparison.isPending,
    },
  ]
    .filter(({ isPending }) => isPending)
    .map(({ recordsPermission }) => recordsPermission);

  return {
    pendingRecordsPermissions,
    objectPermissionWithoutPending: {
      objectMetadataUniversalIdentifier: objectUniversalIdentifier,
      canReadObjectRecords: readComparison.valueWithoutPending,
      canCreateObjectRecords: createComparison.valueWithoutPending,
      canUpdateObjectRecords: updateComparison.valueWithoutPending,
      canSoftDeleteObjectRecords: softDeleteComparison.valueWithoutPending,
      canDestroyObjectRecords: destroyComparison.valueWithoutPending,
    },
  };
};
