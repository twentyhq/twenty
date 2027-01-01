import { type DeclaredRoleGrants } from '@/application/effectiveGrantsType';
import { type RoleGrant } from '@/application/roleGrantType';
import { type RolePermissionGrants } from '@/application/rolePermissionGrantsSchema';
import { buildGrantsFromPredicate } from '@/application/utils/buildGrantsFromPredicate';
import { isGranted } from '@/application/utils/isGranted';
import { resolveEffectiveGrants } from '@/application/utils/resolveEffectiveGrants';

export const restrictGrants = ({
  requested,
  granted,
}: {
  requested: DeclaredRoleGrants;
  granted: DeclaredRoleGrants;
}): RolePermissionGrants => {
  const requestedEffectiveGrants = resolveEffectiveGrants({
    grants: requested,
  });
  const grantedEffectiveGrants = resolveEffectiveGrants({ grants: granted });

  return buildGrantsFromPredicate({
    requested,
    granted,
    isKept: (grant: RoleGrant) =>
      isGranted({ effectiveGrants: requestedEffectiveGrants, grant }) &&
      isGranted({ effectiveGrants: grantedEffectiveGrants, grant }),
  });
};
