import { RECORDS_PERMISSION_BY_OBJECT_PERMISSION_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/records-permission-by-object-permission-column.constant';
import { ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/role-column-by-object-permission-column.constant';
import { type ApplicationGrantRoleObjectPermissionComparison } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-object-permission-comparison.type';
import { type ApplicationGrantRolePermissionsComparison } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions-comparison.type';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { type ObjectPermissionColumn } from 'src/engine/core-modules/application/application-grant-role/types/object-permission-column.type';
import { compareGrantRolePermissionValue } from 'src/engine/core-modules/application/application-grant-role/utils/compare-grant-role-permission-value.util';
import { getDeclaredObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-declared-object-permission.util';
import { getEffectiveObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-effective-object-permission.util';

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
}) => {
  const lookup = { objectUniversalIdentifier, objectPermissionColumn };
  const roleColumn =
    ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN[objectPermissionColumn];

  return compareGrantRolePermissionValue({
    requestedValue: getDeclaredObjectPermission({
      ...lookup,
      permissions: requestedPermissions,
    }),
    requestedRoleValue: requestedPermissions.role[roleColumn],
    grantEffectiveValue: getEffectiveObjectPermission({
      ...lookup,
      permissions: grantPermissions,
    }),
    isOwnedByApplication: ownObjectUniversalIdentifiers.has(
      objectUniversalIdentifier,
    ),
    isRoleValuePending: pendingRole[roleColumn],
    roleValueWithoutPending: roleWithoutPending[roleColumn],
  });
};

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

  const pendingRecordsPermissions = {
    [RECORDS_PERMISSION_BY_OBJECT_PERMISSION_COLUMN.canReadObjectRecords]:
      readComparison.isPending,
    [RECORDS_PERMISSION_BY_OBJECT_PERMISSION_COLUMN.canCreateObjectRecords]:
      createComparison.isPending,
    [RECORDS_PERMISSION_BY_OBJECT_PERMISSION_COLUMN.canUpdateObjectRecords]:
      updateComparison.isPending,
    [RECORDS_PERMISSION_BY_OBJECT_PERMISSION_COLUMN.canSoftDeleteObjectRecords]:
      softDeleteComparison.isPending,
    [RECORDS_PERMISSION_BY_OBJECT_PERMISSION_COLUMN.canDestroyObjectRecords]:
      destroyComparison.isPending,
  };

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
