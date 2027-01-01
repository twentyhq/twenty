import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatRolePermissionFlag } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag.type';

export const buildRoleIdsByInboxChannelId = (
  flatRolePermissionFlagMaps: FlatEntityMaps<FlatRolePermissionFlag>,
): Map<string, string[]> => {
  const roleIdsByInboxChannelId = new Map<string, string[]>();

  for (const flatRolePermissionFlag of Object.values(
    flatRolePermissionFlagMaps.byUniversalIdentifier,
  )) {
    if (!isDefined(flatRolePermissionFlag?.inboxChannelId)) {
      continue;
    }

    const { inboxChannelId, roleId } = flatRolePermissionFlag;
    const roleIds = roleIdsByInboxChannelId.get(inboxChannelId) ?? [];

    roleIds.push(roleId);
    roleIdsByInboxChannelId.set(inboxChannelId, roleIds);
  }

  return roleIdsByInboxChannelId;
};
