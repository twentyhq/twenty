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

type ObjectPermissionLookup = {
  objectUniversalIdentifier: string;
  objectPermissionColumn: ObjectPermissionColumn;
};

const buildRole = (
  computeValue: (
    roleColumn: (typeof ROLE_PERMISSION_COLUMNS)[number],
  ) => boolean,
) =>
  Object.fromEntries(
    ROLE_PERMISSION_COLUMNS.map((roleColumn) => [
      roleColumn,
      computeValue(roleColumn),
    ]),
  ) as GrantRolePermissions['role'];

const buildObjectPermission = (
  objectUniversalIdentifier: string,
  computeValue: (
    objectPermissionColumn: ObjectPermissionColumn,
  ) => boolean | null,
): GrantRoleObjectPermission => ({
  objectMetadataUniversalIdentifier: objectUniversalIdentifier,
  canReadObjectRecords: computeValue('canReadObjectRecords'),
  canCreateObjectRecords: computeValue('canCreateObjectRecords'),
  canUpdateObjectRecords: computeValue('canUpdateObjectRecords'),
  canSoftDeleteObjectRecords: computeValue('canSoftDeleteObjectRecords'),
  canDestroyObjectRecords: computeValue('canDestroyObjectRecords'),
});

const hasDeclaredValue = (objectPermission: GrantRoleObjectPermission) =>
  OBJECT_PERMISSION_COLUMNS.some(
    (objectPermissionColumn) =>
      objectPermission[objectPermissionColumn] !== null,
  );

const toObjectUniversalIdentifiers = (permissions: GrantRolePermissions) =>
  permissions.objectPermissions.map(
    ({ objectMetadataUniversalIdentifier }) =>
      objectMetadataUniversalIdentifier,
  );

const isObjectPermissionPending = ({
  requestedPermissions,
  grantPermissions,
  pendingRole,
  objectUniversalIdentifier,
  objectPermissionColumn,
}: ObjectPermissionLookup &
  ApplicationGrantRolePermissionsComparison & {
    pendingRole: GrantRolePermissions['role'];
  }): boolean => {
  const lookup = { objectUniversalIdentifier, objectPermissionColumn };
  const requestedValue = getDeclaredObjectPermission({
    ...lookup,
    permissions: requestedPermissions,
  });

  // Already shown through its pending switch
  const isCoveredByPendingSwitch =
    requestedValue === null &&
    pendingRole[
      ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN[objectPermissionColumn]
    ];

  if (isCoveredByPendingSwitch) {
    return false;
  }

  return (
    getEffectiveObjectPermission({
      ...lookup,
      permissions: requestedPermissions,
    }) &&
    !getEffectiveObjectPermission({ ...lookup, permissions: grantPermissions })
  );
};

const computeObjectPermissionWithoutPending = ({
  requestedPermissions,
  grantPermissions,
  ownObjectUniversalIdentifiers,
  roleWithoutPending,
  objectUniversalIdentifier,
  objectPermissionColumn,
}: ObjectPermissionLookup &
  ApplicationGrantRolePermissionsComparison & {
    roleWithoutPending: GrantRolePermissions['role'];
  }): boolean | null => {
  const lookup = { objectUniversalIdentifier, objectPermissionColumn };
  const requestedValue = getDeclaredObjectPermission({
    ...lookup,
    permissions: requestedPermissions,
  });
  const requestedEffectiveValue = getEffectiveObjectPermission({
    ...lookup,
    permissions: requestedPermissions,
  });

  const effectiveValue = ownObjectUniversalIdentifiers.has(
    objectUniversalIdentifier,
  )
    ? requestedEffectiveValue
    : requestedEffectiveValue &&
      getEffectiveObjectPermission({
        ...lookup,
        permissions: grantPermissions,
      });

  const roleColumn =
    ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN[objectPermissionColumn];
  const inheritedValue = roleWithoutPending[roleColumn];
  const isSwitchHeldBack =
    inheritedValue !== requestedPermissions.role[roleColumn];

  // Keep the request's own value when it still resolves the same, so nothing pending means an exact copy
  const canKeepRequestedValue =
    effectiveValue === requestedEffectiveValue &&
    (requestedValue !== null || !isSwitchHeldBack);

  if (canKeepRequestedValue) {
    return requestedValue;
  }

  return effectiveValue === inheritedValue ? null : effectiveValue;
};

// Same shape as the roles, where each true value waits for an approval
const computePendingPermissions = (
  comparison: ApplicationGrantRolePermissionsComparison,
): GrantRolePermissions => {
  const {
    requestedPermissions,
    grantPermissions,
    ownObjectUniversalIdentifiers,
  } = comparison;

  const pendingRole = buildRole(
    (roleColumn) =>
      requestedPermissions.role[roleColumn] &&
      !grantPermissions.role[roleColumn],
  );

  const objectUniversalIdentifiers = new Set([
    ...toObjectUniversalIdentifiers(requestedPermissions),
    ...toObjectUniversalIdentifiers(grantPermissions),
  ]);

  const pendingObjectPermissions = [...objectUniversalIdentifiers]
    .filter(
      (objectUniversalIdentifier) =>
        !ownObjectUniversalIdentifiers.has(objectUniversalIdentifier),
    )
    .map((objectUniversalIdentifier) =>
      buildObjectPermission(
        objectUniversalIdentifier,
        (objectPermissionColumn) =>
          isObjectPermissionPending({
            ...comparison,
            pendingRole,
            objectUniversalIdentifier,
            objectPermissionColumn,
          }),
      ),
    )
    .filter((objectPermission) =>
      OBJECT_PERMISSION_COLUMNS.some(
        (objectPermissionColumn) => objectPermission[objectPermissionColumn],
      ),
    );

  return {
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
};

// What a sync writes while an approval waits: with nothing pending, the request itself
const computeRequestedPermissionsWithoutPending = (
  comparison: ApplicationGrantRolePermissionsComparison,
): GrantRolePermissions => {
  const {
    requestedPermissions,
    grantPermissions,
    ownObjectUniversalIdentifiers,
  } = comparison;

  const roleWithoutPending = buildRole(
    (roleColumn) =>
      requestedPermissions.role[roleColumn] &&
      grantPermissions.role[roleColumn],
  );

  const requestedObjectUniversalIdentifiers = new Set(
    toObjectUniversalIdentifiers(requestedPermissions),
  );

  // The grant's and own objects too: a held back switch can leave them needing an explicit value
  const objectUniversalIdentifiers = new Set([
    ...requestedObjectUniversalIdentifiers,
    ...toObjectUniversalIdentifiers(grantPermissions),
    ...ownObjectUniversalIdentifiers,
  ]);

  const objectPermissionsWithoutPending = [...objectUniversalIdentifiers]
    .map((objectUniversalIdentifier) =>
      buildObjectPermission(
        objectUniversalIdentifier,
        (objectPermissionColumn) =>
          computeObjectPermissionWithoutPending({
            ...comparison,
            roleWithoutPending,
            objectUniversalIdentifier,
            objectPermissionColumn,
          }),
      ),
    )
    .filter(
      (objectPermission) =>
        requestedObjectUniversalIdentifiers.has(
          objectPermission.objectMetadataUniversalIdentifier,
        ) || hasDeclaredValue(objectPermission),
    );

  return {
    role: roleWithoutPending,
    objectPermissions: objectPermissionsWithoutPending,
    permissionFlagUniversalIdentifiers:
      requestedPermissions.permissionFlagUniversalIdentifiers.filter(
        (permissionFlagUniversalIdentifier) =>
          grantPermissions.permissionFlagUniversalIdentifiers.includes(
            permissionFlagUniversalIdentifier,
          ),
      ),
  };
};

const hasPendingPermissions = (pendingPermissions: GrantRolePermissions) =>
  Object.values(pendingPermissions.role).some(Boolean) ||
  isNonEmptyArray(pendingPermissions.objectPermissions) ||
  isNonEmptyArray(pendingPermissions.permissionFlagUniversalIdentifiers);

// What the request asks for beyond the grant on objects the application doesn't own, and the request
// without it. Both come from one comparison so what is held back is always what is shown as pending
export const computeApplicationGrantRolePermissions = (
  comparison: ApplicationGrantRolePermissionsComparison,
): {
  pendingPermissions: GrantRolePermissions | null;
  requestedPermissionsWithoutPending: GrantRolePermissions;
} => {
  const pendingPermissions = computePendingPermissions(comparison);
  const requestedPermissionsWithoutPending =
    computeRequestedPermissionsWithoutPending(comparison);

  return {
    pendingPermissions: hasPendingPermissions(pendingPermissions)
      ? pendingPermissions
      : null,
    requestedPermissionsWithoutPending,
  };
};
