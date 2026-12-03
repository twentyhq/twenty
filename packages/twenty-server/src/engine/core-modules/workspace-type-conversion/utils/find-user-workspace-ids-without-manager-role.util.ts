import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatRoleTargetFromForeignKey } from 'src/engine/metadata-modules/flat-role-target/utils/find-flat-role-target-from-foreign-key.util';
import { WORKSPACE_MANAGER_ROLE_UNIVERSAL_IDENTIFIERS } from 'src/engine/metadata-modules/role/constants/workspace-manager-role-universal-identifiers.constant';

export const findUserWorkspaceIdsWithoutManagerRole = ({
  userWorkspaceIds,
  flatRoleTargetMaps,
  flatRoleMaps,
}: {
  userWorkspaceIds: string[];
} & Pick<AllFlatEntityMaps, 'flatRoleTargetMaps' | 'flatRoleMaps'>): string[] =>
  userWorkspaceIds.filter((userWorkspaceId) => {
    const flatRoleTarget = findFlatRoleTargetFromForeignKey({
      flatRoleTargetMaps,
      targetMetadataForeignKey: 'userWorkspaceId',
      targetId: userWorkspaceId,
    });

    const flatRole = isDefined(flatRoleTarget)
      ? findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: flatRoleTarget.roleId,
          flatEntityMaps: flatRoleMaps,
        })
      : undefined;

    return (
      !isDefined(flatRole) ||
      !WORKSPACE_MANAGER_ROLE_UNIVERSAL_IDENTIFIERS.includes(
        flatRole.universalIdentifier,
      )
    );
  });
