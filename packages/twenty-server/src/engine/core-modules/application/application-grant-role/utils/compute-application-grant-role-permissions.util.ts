import {
  type ApprovedPermissions,
  buildRecordsPermissions,
  type DeclaredRoleGrants,
  diffGrants,
  type RoleGrant,
  type RolePermissionGrants,
  restrictGrants,
  resolveCreateGrant,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { addOwnGrantsToGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/add-own-grants-to-grant-role-permissions.util';
import { type ApplicationGrantRolePermissionsComparison } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions-comparison.type';

const isCoveredByPendingRoleWideGrant = ({
  grant,
  pendingGrants,
  requestedPermissions,
}: {
  grant: RoleGrant;
  pendingGrants: RoleGrant[];
  requestedPermissions: DeclaredRoleGrants;
}): boolean => {
  switch (grant.type) {
    case 'OBJECT_RECORDS': {
      const requestedObject =
        requestedPermissions.recordsPermissions?.objects?.find(
          ({ objectUniversalIdentifier }) =>
            objectUniversalIdentifier === grant.objectUniversalIdentifier,
        );
      const declaredValue =
        grant.action === 'canCreateAllRecords'
          ? resolveCreateGrant(requestedObject ?? {})
          : requestedObject?.[grant.action];

      return (
        !isDefined(declaredValue) &&
        pendingGrants.some(
          (pendingGrant) =>
            pendingGrant.type === 'ALL_OBJECT_RECORDS' &&
            pendingGrant.action === grant.action,
        )
      );
    }
    case 'APPLICATION':
      return (
        !(requestedPermissions.applicationPermissions ?? []).some(
          ({ applicationUniversalIdentifier }) =>
            applicationUniversalIdentifier ===
            grant.applicationUniversalIdentifier,
        ) &&
        pendingGrants.some(
          (pendingGrant) => pendingGrant.type === 'ALL_APPLICATIONS',
        )
      );
    default:
      return false;
  }
};

const fromPendingGrantsToApprovedPermissions = (
  pendingGrants: RoleGrant[],
): ApprovedPermissions => {
  const isPending = (isMatching: (grant: RoleGrant) => boolean) =>
    pendingGrants.some(isMatching);
  const pendingObjectUniversalIdentifiers = new Set(
    pendingGrants.flatMap((grant) =>
      grant.type === 'OBJECT_RECORDS' ? [grant.objectUniversalIdentifier] : [],
    ),
  );
  const pendingApplicationUniversalIdentifiers = new Set(
    pendingGrants.flatMap((grant) =>
      grant.type === 'APPLICATION'
        ? [grant.applicationUniversalIdentifier]
        : [],
    ),
  );
  const canAccessAllInboxChannels = isPending(
    (grant) => grant.type === 'ALL_INBOX_CHANNELS',
  );

  return {
    recordsPermissions: {
      ...buildRecordsPermissions((action) =>
        isPending(
          (grant) =>
            grant.type === 'ALL_OBJECT_RECORDS' && grant.action === action,
        ),
      ),
      objects: [...pendingObjectUniversalIdentifiers].map(
        (objectUniversalIdentifier) => ({
          objectUniversalIdentifier,
          ...buildRecordsPermissions((action) =>
            isPending(
              (grant) =>
                grant.type === 'OBJECT_RECORDS' &&
                grant.objectUniversalIdentifier === objectUniversalIdentifier &&
                grant.action === action,
            ),
          ),
        }),
      ),
    },
    canUpdateAllSettings: isPending((grant) => grant.type === 'ALL_SETTINGS'),
    canAccessAllTools: isPending((grant) => grant.type === 'ALL_TOOLS'),
    canAccessAllInboxChannels,
    canAccessAllApplications: isPending(
      (grant) => grant.type === 'ALL_APPLICATIONS',
    ),
    applicationPermissions: [...pendingApplicationUniversalIdentifiers].map(
      (applicationUniversalIdentifier) => ({
        applicationUniversalIdentifier,
        canAccessApplication: isPending(
          (grant) =>
            grant.type === 'APPLICATION' &&
            grant.applicationUniversalIdentifier ===
              applicationUniversalIdentifier &&
            grant.action === 'canAccessApplication',
        ),
        canAccessAllPermissionFlags: isPending(
          (grant) =>
            grant.type === 'APPLICATION' &&
            grant.applicationUniversalIdentifier ===
              applicationUniversalIdentifier &&
            grant.action === 'canAccessAllPermissionFlags',
        ),
      }),
    ),
    permissionFlagUniversalIdentifiers: pendingGrants.flatMap((grant) =>
      grant.type === 'PERMISSION_FLAG'
        ? [grant.permissionFlagUniversalIdentifier]
        : [],
    ),
  };
};

export const computeApplicationGrantRolePermissions = (
  comparison: ApplicationGrantRolePermissionsComparison,
): {
  pendingPermissions: ApprovedPermissions | null;
  requestedPermissionsWithoutPending: RolePermissionGrants;
} => {
  const { requestedPermissions } = comparison;
  const grantPermissions = addOwnGrantsToGrantRolePermissions(comparison);
  const pendingGrants = diffGrants({
    requested: requestedPermissions,
    granted: grantPermissions,
  });
  const reportedPendingGrants = pendingGrants.filter(
    (grant) =>
      !isCoveredByPendingRoleWideGrant({
        grant,
        pendingGrants,
        requestedPermissions,
      }),
  );

  return {
    pendingPermissions:
      reportedPendingGrants.length > 0
        ? fromPendingGrantsToApprovedPermissions(reportedPendingGrants)
        : null,
    requestedPermissionsWithoutPending: restrictGrants({
      requested: requestedPermissions,
      granted: grantPermissions,
    }),
  };
};
