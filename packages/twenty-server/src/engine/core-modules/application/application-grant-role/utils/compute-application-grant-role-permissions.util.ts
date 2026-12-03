import { isNonEmptyArray } from 'twenty-shared/utils';

import { ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/role-column-by-object-permission-column.constant';
import { ROLE_PERMISSION_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/role-permission-columns.constant';
import { OBJECT_PERMISSION_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/object-permission-columns.constant';
import { type ObjectPermissionColumn } from 'src/engine/core-modules/application/application-grant-role/types/object-permission-column.type';
import { type ApplicationGrantRolePermissionsComparison } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions-comparison.type';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { getDeclaredObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-declared-object-permission.util';
import { getEffectiveObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-effective-object-permission.util';

// Same shape as the roles, where each true value waits for an approval
const computePendingPermissions = ({
  requestedPermissions,
  grantPermissions,
  ownObjectUniversalIdentifiers,
}: ApplicationGrantRolePermissionsComparison): GrantRolePermissions => {
  const role = Object.fromEntries(
    ROLE_PERMISSION_COLUMNS.map((roleSwitch) => [
      roleSwitch,
      requestedPermissions.role[roleSwitch] &&
        !grantPermissions.role[roleSwitch],
    ]),
  ) as GrantRolePermissions['role'];

  const objectUniversalIdentifiers = new Set(
    [
      ...requestedPermissions.objectPermissions,
      ...grantPermissions.objectPermissions,
    ].map(
      ({ objectMetadataUniversalIdentifier }) =>
        objectMetadataUniversalIdentifier,
    ),
  );

  const objectPermissions = [...objectUniversalIdentifiers]
    .filter(
      (objectUniversalIdentifier) =>
        !ownObjectUniversalIdentifiers.has(objectUniversalIdentifier),
    )
    .map((objectUniversalIdentifier) => ({
      objectMetadataUniversalIdentifier: objectUniversalIdentifier,
      ...(Object.fromEntries(
        OBJECT_PERMISSION_COLUMNS.map((objectPermissionColumn) => {
          const isCoveredByPendingSwitch =
            getDeclaredObjectPermission({
              permissions: requestedPermissions,
              objectUniversalIdentifier,
              objectPermissionColumn,
            }) === null &&
            role[
              ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN[objectPermissionColumn]
            ];

          return [
            objectPermissionColumn,
            !isCoveredByPendingSwitch &&
              getEffectiveObjectPermission({
                permissions: requestedPermissions,
                objectUniversalIdentifier,
                objectPermissionColumn,
              }) &&
              !getEffectiveObjectPermission({
                permissions: grantPermissions,
                objectUniversalIdentifier,
                objectPermissionColumn,
              }),
          ];
        }),
      ) as Record<ObjectPermissionColumn, boolean>),
    }))
    .filter((objectPermission) =>
      OBJECT_PERMISSION_COLUMNS.some(
        (objectPermissionColumn) => objectPermission[objectPermissionColumn],
      ),
    );

  return {
    role,
    objectPermissions,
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
const computeRequestedPermissionsWithoutPending = ({
  requestedPermissions,
  grantPermissions,
  ownObjectUniversalIdentifiers,
}: ApplicationGrantRolePermissionsComparison): GrantRolePermissions => {
  const role = Object.fromEntries(
    ROLE_PERMISSION_COLUMNS.map((roleSwitch) => [
      roleSwitch,
      requestedPermissions.role[roleSwitch] &&
        grantPermissions.role[roleSwitch],
    ]),
  ) as GrantRolePermissions['role'];

  const requestedObjectUniversalIdentifiers = new Set(
    requestedPermissions.objectPermissions.map(
      ({ objectMetadataUniversalIdentifier }) =>
        objectMetadataUniversalIdentifier,
    ),
  );

  const objectUniversalIdentifiers = new Set([
    ...requestedObjectUniversalIdentifiers,
    ...grantPermissions.objectPermissions.map(
      ({ objectMetadataUniversalIdentifier }) =>
        objectMetadataUniversalIdentifier,
    ),
    ...ownObjectUniversalIdentifiers,
  ]);

  const objectPermissions = [...objectUniversalIdentifiers].flatMap(
    (objectUniversalIdentifier) => {
      const objectPermission: GrantRolePermissions['objectPermissions'][number] =
        {
          objectMetadataUniversalIdentifier: objectUniversalIdentifier,
          ...(Object.fromEntries(
            OBJECT_PERMISSION_COLUMNS.map((objectPermissionColumn) => {
              const roleColumn =
                ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN[objectPermissionColumn];
              const lookup = {
                permissions: requestedPermissions,
                objectUniversalIdentifier,
                objectPermissionColumn,
              };
              const requestedValue = getDeclaredObjectPermission(lookup);
              const requestedEffectiveValue =
                getEffectiveObjectPermission(lookup);

              const approvedValue = ownObjectUniversalIdentifiers.has(
                objectUniversalIdentifier,
              )
                ? requestedEffectiveValue
                : requestedEffectiveValue &&
                  getEffectiveObjectPermission({
                    ...lookup,
                    permissions: grantPermissions,
                  });

              // Keep the request's own value when it still resolves the same, so nothing pending means an exact copy
              const canKeepRequestedValue =
                approvedValue === requestedEffectiveValue &&
                (requestedValue !== null ||
                  role[roleColumn] === requestedPermissions.role[roleColumn]);

              if (canKeepRequestedValue) {
                return [objectPermissionColumn, requestedValue];
              }

              return [
                objectPermissionColumn,
                approvedValue === role[roleColumn] ? null : approvedValue,
              ];
            }),
          ) as Record<ObjectPermissionColumn, boolean | null>),
        };

      const isKept =
        requestedObjectUniversalIdentifiers.has(objectUniversalIdentifier) ||
        OBJECT_PERMISSION_COLUMNS.some(
          (objectPermissionColumn) =>
            objectPermission[objectPermissionColumn] !== null,
        );

      return isKept ? [objectPermission] : [];
    },
  );

  return {
    role,
    objectPermissions,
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
  args: ApplicationGrantRolePermissionsComparison,
): {
  pendingPermissions: GrantRolePermissions | null;
  requestedPermissionsWithoutPending: GrantRolePermissions;
} => {
  const pendingPermissions = computePendingPermissions(args);

  return {
    pendingPermissions: hasPendingPermissions(pendingPermissions)
      ? pendingPermissions
      : null,
    requestedPermissionsWithoutPending:
      computeRequestedPermissionsWithoutPending(args),
  };
};
