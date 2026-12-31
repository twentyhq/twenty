import {
  buildGrantsFromPredicate,
  type DeclaredRoleGrants,
  isGranted,
  resolveEffectiveGrants,
  restrictGrants,
  type RoleGrant,
  type RolePermissionGrants,
} from 'twenty-shared/application';

import { type ApplicationGrantRolePermissionsComparison } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions-comparison.type';
import { addOwnGrantsToGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/add-own-grants-to-grant-role-permissions.util';
import { withGrantedPermissionFlags } from 'src/engine/core-modules/application/application-grant-role/utils/with-granted-permission-flags.util';

const isRecordsGrant = (
  grant: RoleGrant,
): grant is Extract<
  RoleGrant,
  { type: 'ALL_OBJECT_RECORDS' | 'OBJECT_RECORDS' }
> => grant.type === 'ALL_OBJECT_RECORDS' || grant.type === 'OBJECT_RECORDS';

export const mergeApplicationGrantRolePermissions = ({
  previousRequestedPermissions,
  ...comparison
}: ApplicationGrantRolePermissionsComparison & {
  previousRequestedPermissions: DeclaredRoleGrants;
}): RolePermissionGrants => {
  const { requestedPermissions, grantPermissions } = comparison;

  const previousRequested = resolveEffectiveGrants({
    grants: previousRequestedPermissions,
  });
  const requested = resolveEffectiveGrants({ grants: requestedPermissions });
  const granted = resolveEffectiveGrants({ grants: grantPermissions });
  const requestedOnOwnGrants = resolveEffectiveGrants({
    grants: restrictGrants({
      requested: requestedPermissions,
      granted: addOwnGrantsToGrantRolePermissions({
        ...comparison,
        grantPermissions: {},
      }),
    }),
  });

  const isNoLongerRequested = (grant: RoleGrant) =>
    isGranted({ effectiveGrants: previousRequested, grant }) &&
    !isGranted({ effectiveGrants: requested, grant });

  // Other actions are useless without read, and a role can't have role-wide ones without it
  const isDroppedByApplication = (grant: RoleGrant) =>
    isNoLongerRequested(grant) ||
    (isRecordsGrant(grant) &&
      isNoLongerRequested({ ...grant, action: 'canReadAllRecords' }) &&
      !isGranted({ effectiveGrants: requested, grant }));

  return buildGrantsFromPredicate({
    requested: withGrantedPermissionFlags(comparison),
    // Only objects listed here get their own entry, and a new own object is in neither side yet
    granted: addOwnGrantsToGrantRolePermissions(comparison),
    isKept: (grant) =>
      (isGranted({ effectiveGrants: granted, grant }) &&
        !isDroppedByApplication(grant)) ||
      isGranted({ effectiveGrants: requestedOnOwnGrants, grant }),
  });
};
