import { isDefined } from 'twenty-shared/utils';

import { type FlatInboxChannelRole } from 'src/engine/metadata-modules/flat-inbox-channel-role/types/flat-inbox-channel-role.type';
import { type FlatInboxChannel } from 'src/engine/metadata-modules/flat-inbox-channel/types/flat-inbox-channel.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatRoleApplicationMaps } from 'src/engine/metadata-modules/flat-role-application/types/flat-role-application-maps.type';
import { type FlatRolePermissionFlagMaps } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag-maps.type';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';
import { type FlatRoleMaps } from 'src/engine/metadata-modules/flat-role/types/flat-role-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { findInboxThreadAccessibleChannelIdsByRoles } from 'src/engine/permissions/internal/inbox-thread-access/utils/find-inbox-thread-accessible-channel-ids-by-roles.util';

export const findInboxThreadAccessibleChannelIdsByApplicationId = ({
  applicationIds,
  flatRoleTargetByApplicationIdMaps,
  flatRoleMaps,
  flatRolePermissionFlagMaps,
  flatRoleApplicationMaps,
  flatAgentChatChannelMaps,
  flatAgentChatChannelRoleMaps,
}: {
  applicationIds: string[];
  flatRoleTargetByApplicationIdMaps: Partial<
    Record<string, Pick<FlatRoleTarget, 'roleId'>>
  >;
  flatRoleMaps: FlatRoleMaps;
  flatRolePermissionFlagMaps: FlatRolePermissionFlagMaps;
  flatRoleApplicationMaps: FlatRoleApplicationMaps;
  flatAgentChatChannelMaps: FlatEntityMaps<FlatInboxChannel>;
  flatAgentChatChannelRoleMaps: FlatEntityMaps<FlatInboxChannelRole>;
}): Map<string, string[]> => {
  const rolesByApplicationId = new Map<string, FlatRole[]>();

  for (const applicationId of applicationIds) {
    const roleId = flatRoleTargetByApplicationIdMaps[applicationId]?.roleId;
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
    flatRolePermissionFlagMaps,
    flatRoleApplicationMaps,
    flatAgentChatChannelMaps,
    flatAgentChatChannelRoleMaps,
  });
};
