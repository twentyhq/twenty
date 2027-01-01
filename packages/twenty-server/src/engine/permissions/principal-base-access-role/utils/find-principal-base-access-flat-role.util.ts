import { isDefined } from 'twenty-shared/utils';

import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type FlatRoleMaps } from 'src/engine/metadata-modules/flat-role/types/flat-role-maps.type';
import { type BaseAccessRolePrincipal } from 'src/engine/permissions/internal/principal-base-access-role/types/principal-base-access-role.type';
import { getPrincipalBaseAccessRoleUniversalIdentifier } from 'src/engine/permissions/principal-base-access-role/utils/get-principal-base-access-role-universal-identifier.util';
import { isPrincipalBaseAccessRole } from 'src/engine/permissions/principal-base-access-role/utils/is-principal-base-access-role.util';

export const findPrincipalBaseAccessFlatRole = ({
  flatRoleMaps,
  principal,
  workspaceCustomApplicationId,
}: {
  flatRoleMaps: FlatRoleMaps;
  principal: BaseAccessRolePrincipal;
  workspaceCustomApplicationId: string;
}): FlatRole | undefined => {
  const flatRole =
    flatRoleMaps.byUniversalIdentifier[
      getPrincipalBaseAccessRoleUniversalIdentifier({ principal })
    ];

  if (
    !isDefined(flatRole) ||
    !isPrincipalBaseAccessRole(flatRole) ||
    flatRole.applicationId !== workspaceCustomApplicationId
  ) {
    return undefined;
  }

  return flatRole;
};
