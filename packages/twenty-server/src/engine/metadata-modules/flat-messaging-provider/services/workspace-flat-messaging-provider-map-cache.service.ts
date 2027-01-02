import { Injectable } from '@nestjs/common';

import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';

import { type FlatMessagingProviderMaps } from 'src/engine/metadata-modules/flat-messaging-provider/types/flat-messaging-provider-maps.type';
import { computeFlatEntityMapsFromRows } from 'src/engine/metadata-modules/flat-entity/utils/compute-flat-entity-maps-from-rows.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';

const FLAT_MESSAGING_PROVIDER_ROWS_REQUIREMENT = {
  messagingProvider: true,
  application: ['id', 'universalIdentifier', 'deletedAt'],
} as const;

@Injectable()
@WorkspaceCache('flatMessagingProviderMaps', { packingPonderation: 1 })
export class WorkspaceFlatMessagingProviderMapCacheService extends MetadataFlatEntityMapsCacheProvider<'messagingProvider'> {
  override readonly rowsRequirement = FLAT_MESSAGING_PROVIDER_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_MESSAGING_PROVIDER_ROWS_REQUIREMENT
  >): FlatMessagingProviderMaps {
    return computeFlatEntityMapsFromRows({
      metadataName: 'messagingProvider',
      rows,
      excludeDeletedApplications: true,
    });
  }
}
