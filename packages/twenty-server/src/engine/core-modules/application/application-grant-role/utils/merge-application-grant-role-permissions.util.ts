import {
  buildGrantsFromPredicate,
  type DeclaredRoleGrants,
  isGranted,
  resolveCreateGrant,
  resolveEffectiveGrants,
  restrictGrants,
  type RoleGrant,
  type RolePermissionGrants,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type ApplicationGrantRolePermissionsComparison } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions-comparison.type';
import { addOwnGrantsToGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/add-own-grants-to-grant-role-permissions.util';

const findDeclaredObjectValue = ({
  grants,
  grant,
}: {
  grants: DeclaredRoleGrants;
  grant: Extract<RoleGrant, { type: 'OBJECT_RECORDS' }>;
}): boolean | undefined => {
  const objectGrants = grants.recordsPermissions?.objects?.find(
    ({ objectUniversalIdentifier }) =>
      objectUniversalIdentifier === grant.objectUniversalIdentifier,
  );

  if (!isDefined(objectGrants)) {
    return undefined;
  }

  return grant.action === 'canCreateAllRecords'
    ? resolveCreateGrant(objectGrants)
    : objectGrants[grant.action];
};

// Applies only the app's own change between two versions of its request: what it dropped is
// removed, what it added is applied on its own objects only (the rest stays pending), and the
// rest of the grant, the admin's additions included, is left alone.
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

  // An object value the grant declares but the previous request didn't is the admin's, even
  // when the previous request reached that object through a role-wide switch it now drops
  const isDeclaredByAdmin = (grant: RoleGrant) =>
    grant.type === 'OBJECT_RECORDS' &&
    isDefined(findDeclaredObjectValue({ grants: grantPermissions, grant })) &&
    !isDefined(
      findDeclaredObjectValue({ grants: previousRequestedPermissions, grant }),
    );

  const isDroppedByApplication = (grant: RoleGrant) =>
    isGranted({ effectiveGrants: previousRequested, grant }) &&
    !isGranted({ effectiveGrants: requested, grant }) &&
    !isDeclaredByAdmin(grant);

  return buildGrantsFromPredicate({
    requested: requestedPermissions,
    granted: grantPermissions,
    isKept: (grant) =>
      (isGranted({ effectiveGrants: granted, grant }) &&
        !isDroppedByApplication(grant)) ||
      isGranted({ effectiveGrants: requestedOnOwnGrants, grant }),
  });
};
