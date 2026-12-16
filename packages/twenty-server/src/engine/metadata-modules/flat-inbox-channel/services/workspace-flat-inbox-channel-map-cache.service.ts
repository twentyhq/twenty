import { Injectable } from '@nestjs/common';

import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatInboxChannelMaps } from 'src/engine/metadata-modules/flat-inbox-channel/types/flat-inbox-channel-maps.type';
import { fromInboxChannelEntityToFlatInboxChannel } from 'src/engine/metadata-modules/flat-inbox-channel/utils/from-inbox-channel-entity-to-flat-inbox-channel.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';
import { createIdToUniversalIdentifierMap } from 'src/engine/workspace-cache/utils/create-id-to-universal-identifier-map.util';
import { addFlatEntityToFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/utils/add-flat-entity-to-flat-entity-maps-through-mutation-or-throw.util';

const FLAT_INBOX_CHANNEL_ROWS_REQUIREMENT = {
  agentChatChannel: true,
  application: ['id', 'universalIdentifier'],
  agentChatChannelRole: {
    columns: ['id', 'universalIdentifier'],
    groupBy: ['channelId'],
  },
  navigationMenuItem: {
    columns: ['id', 'universalIdentifier'],
    groupBy: ['agentChatChannelId'],
  },
} as const;

@Injectable()
@WorkspaceCache('flatAgentChatChannelMaps', { packingPonderation: 1 })
export class WorkspaceFlatInboxChannelMapCacheService extends MetadataFlatEntityMapsCacheProvider<'agentChatChannel'> {
  override readonly rowsRequirement = FLAT_INBOX_CHANNEL_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_INBOX_CHANNEL_ROWS_REQUIREMENT
  >): FlatInboxChannelMaps {
    const {
      agentChatChannel: inboxChannels,
      application: applications,
      agentChatChannelRole: channelRoles,
      navigationMenuItem: navigationMenuItems,
    } = rows;

    const applicationIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(applications);

    const flatInboxChannelMaps = createEmptyFlatEntityMaps();

    for (const inboxChannelEntity of inboxChannels) {
      const flatInboxChannel = fromInboxChannelEntityToFlatInboxChannel({
        entity: {
          ...inboxChannelEntity,
          channelRoles:
            channelRoles.byChannelId.get(inboxChannelEntity.id) || [],
          navigationMenuItems:
            navigationMenuItems.byAgentChatChannelId.get(
              inboxChannelEntity.id,
            ) || [],
        },
        applicationIdToUniversalIdentifierMap,
      });

      addFlatEntityToFlatEntityMapsThroughMutationOrThrow({
        flatEntity: flatInboxChannel,
        flatEntityMapsToMutate: flatInboxChannelMaps,
      });
    }

    return flatInboxChannelMaps;
  }
}
