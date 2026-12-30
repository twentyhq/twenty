import { type RoleAccess } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type FlatRolePermissionFlag } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag.type';
import { type FlatInboxChannel } from 'src/engine/metadata-modules/flat-inbox-channel/types/flat-inbox-channel.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type RoleIdsByTarget } from 'src/engine/metadata-modules/role-target/types/role-ids-by-target.type';
import { type FlatRoleMaps } from 'src/engine/metadata-modules/flat-role/types/flat-role-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { findInboxThreadAccessibleChannelIdsByRoles } from 'src/engine/permissions/internal/inbox-thread-access/utils/find-inbox-thread-accessible-channel-ids-by-roles.util';

export const findInboxThreadAccessibleChannelIdsByApplicationId = ({
  applicationIds,
  roleIdsByTarget,
  flatRoleMaps,
  rolesAccess,
  flatAgentChatChannelMaps,
  flatRolePermissionFlagMaps,
}: {
  applicationIds: string[];
  roleIdsByTarget: Pick<RoleIdsByTarget, 'targetApplicationId'>;
  flatRoleMaps: FlatRoleMaps;
  rolesAccess: Record<string, RoleAccess>;
  flatAgentChatChannelMaps: FlatEntityMaps<FlatInboxChannel>;
  flatRolePermissionFlagMaps: FlatEntityMaps<FlatRolePermissionFlag>;
}): Map<string, string[]> => {
  const rolesByApplicationId = new Map<string, FlatRole[]>();

  for (const applicationId of applicationIds) {
    const roleId = roleIdsByTarget.targetApplicationId[applicationId]?.[0];
    const flatRole = isDefined(roleId)
      ? findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: roleId,
          flatEntityMaps: flatRoleMaps,
        })
      : undefined;

    if (isDefined(flatRole)) {
      rolesByApplicationId.set(applicationId, [flatRole]);
    }
  }

  return findInboxThreadAccessibleChannelIdsByRoles({
    rolesByKey: rolesByApplicationId,
    rolesAccess,
    flatAgentChatChannelMaps,
    flatRolePermissionFlagMaps,
  });
};
