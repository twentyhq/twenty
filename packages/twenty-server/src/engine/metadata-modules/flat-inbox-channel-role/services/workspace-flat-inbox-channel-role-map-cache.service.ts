import { Injectable } from '@nestjs/common';

import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatInboxChannelRoleMaps } from 'src/engine/metadata-modules/flat-inbox-channel-role/types/flat-inbox-channel-role-maps.type';
import { fromInboxChannelRoleEntityToFlatInboxChannelRole } from 'src/engine/metadata-modules/flat-inbox-channel-role/utils/from-inbox-channel-role-entity-to-flat-inbox-channel-role.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';
import { createIdToUniversalIdentifierMap } from 'src/engine/workspace-cache/utils/create-id-to-universal-identifier-map.util';
import { addFlatEntityToFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/utils/add-flat-entity-to-flat-entity-maps-through-mutation-or-throw.util';

const FLAT_INBOX_CHANNEL_ROLE_ROWS_REQUIREMENT = {
  agentChatChannelRole: true,
  application: ['id', 'universalIdentifier'],
  agentChatChannel: ['id', 'universalIdentifier'],
  role: ['id', 'universalIdentifier'],
} as const;

@Injectable()
@WorkspaceCache('flatAgentChatChannelRoleMaps', { packingPonderation: 1 })
export class WorkspaceFlatInboxChannelRoleMapCacheService extends MetadataFlatEntityMapsCacheProvider<'agentChatChannelRole'> {
  override readonly rowsRequirement = FLAT_INBOX_CHANNEL_ROLE_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_INBOX_CHANNEL_ROLE_ROWS_REQUIREMENT
  >): FlatInboxChannelRoleMaps {
    const {
      agentChatChannelRole: inboxChannelRoles,
      application: applications,
      agentChatChannel: inboxChannels,
      role: roles,
    } = rows;

    const applicationIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(applications);
    const agentChatChannelIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(inboxChannels);
    const roleIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(roles);

    const flatInboxChannelRoleMaps = createEmptyFlatEntityMaps();

    for (const inboxChannelRoleEntity of inboxChannelRoles) {
      const flatInboxChannelRole =
        fromInboxChannelRoleEntityToFlatInboxChannelRole({
          entity: inboxChannelRoleEntity,
          applicationIdToUniversalIdentifierMap,
          agentChatChannelIdToUniversalIdentifierMap,
          roleIdToUniversalIdentifierMap,
        });

      addFlatEntityToFlatEntityMapsThroughMutationOrThrow({
        flatEntity: flatInboxChannelRole,
        flatEntityMapsToMutate: flatInboxChannelRoleMaps,
      });
    }

    return flatInboxChannelRoleMaps;
  }
}
