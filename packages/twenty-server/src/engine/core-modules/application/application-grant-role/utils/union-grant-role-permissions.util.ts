import {
  buildGrantsFromPredicate,
  type DeclaredRoleGrants,
  isGranted,
  resolveEffectiveGrants,
  type RolePermissionGrants,
} from 'twenty-shared/application';

import { withGrantedPermissionFlags } from 'src/engine/core-modules/application/application-grant-role/utils/with-granted-permission-flags.util';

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
    requested: withGrantedPermissionFlags({
      requestedPermissions,
      grantPermissions,
    }),
    granted: grantPermissions,
    isKept: (grant) =>
      isGranted({ effectiveGrants: requested, grant }) ||
      isGranted({ effectiveGrants: granted, grant }),
  });
};
