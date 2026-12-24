import { isNonEmptyString } from '@sniptt/guards';
import {
  isTwentyPermissionFlagGrantedByRoleAccess,
  type RoleAccess,
} from 'twenty-shared/application';
import { type PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type FlatRoleTargetMaps } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target-maps.type';
import { type FlatRoleMaps } from 'src/engine/metadata-modules/flat-role/types/flat-role-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';

export const resolveUserWorkspaceIdsWithPermissionFlag = ({
  permissionFlag,
  flatRoleMaps,
  rolesAccess,
  flatRoleTargetMaps,
}: {
  permissionFlag: PermissionFlagType;
  flatRoleMaps: FlatRoleMaps;
  rolesAccess: Record<string, RoleAccess>;
  flatRoleTargetMaps: FlatRoleTargetMaps;
}): string[] => {
  const flatRolesWithPermissionFlag = Object.values(
    flatRoleMaps.byUniversalIdentifier,
  )
    .filter(isDefined)
    .filter((flatRole) => {
      const roleAccess = rolesAccess[flatRole.id];

      return (
        isDefined(roleAccess) &&
        isTwentyPermissionFlagGrantedByRoleAccess({
          roleAccess,
          permissionFlag,
        })
      );
    });

  const userWorkspaceIds = new Set<string>();

  for (const flatRole of flatRolesWithPermissionFlag) {
    for (const roleTargetId of flatRole.roleTargetIds) {
      const flatRoleTarget = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: roleTargetId,
        flatEntityMaps: flatRoleTargetMaps,
      });

      if (
        isDefined(flatRoleTarget) &&
        isNonEmptyString(flatRoleTarget.userWorkspaceId)
      ) {
        userWorkspaceIds.add(flatRoleTarget.userWorkspaceId);
      }
    }
  }

  return [...userWorkspaceIds];
};
