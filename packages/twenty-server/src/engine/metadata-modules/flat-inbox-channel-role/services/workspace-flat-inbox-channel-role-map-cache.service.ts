import { Injectable } from '@nestjs/common';

import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';

import { type FlatInboxChannelRoleMaps } from 'src/engine/metadata-modules/flat-inbox-channel-role/types/flat-inbox-channel-role-maps.type';
import { computeFlatEntityMapsFromRows } from 'src/engine/metadata-modules/flat-entity/utils/compute-flat-entity-maps-from-rows.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';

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
    return computeFlatEntityMapsFromRows({
      metadataName: 'agentChatChannelRole',
      rows,
    });
  }
}
