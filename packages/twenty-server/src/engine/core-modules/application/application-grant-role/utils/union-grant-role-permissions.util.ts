import {
  buildGrantsFromPredicate,
  type DeclaredRoleGrants,
  isGranted,
  resolveEffectiveGrants,
  type RolePermissionGrants,
} from 'twenty-shared/application';

export const unionGrantRolePermissions = ({
  requestedPermissions,
  grantPermissions,
}: {
  requestedPermissions: DeclaredRoleGrants;
  grantPermissions: DeclaredRoleGrants;
}): RolePermissionGrants => {
  const requested = resolveEffectiveGrants({ grants: requestedPermissions });
  const granted = resolveEffectiveGrants({ grants: grantPermissions });

  return buildGrantsFromPredicate({
    requested: requestedPermissions,
    granted: grantPermissions,
    isKept: (grant) =>
      isGranted({ effectiveGrants: requested, grant }) ||
      isGranted({ effectiveGrants: granted, grant }),
  });
};
