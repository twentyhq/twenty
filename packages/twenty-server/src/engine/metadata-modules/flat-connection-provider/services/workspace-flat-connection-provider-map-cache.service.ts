import { Injectable } from '@nestjs/common';

import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';

import { type FlatConnectionProviderMaps } from 'src/engine/metadata-modules/flat-connection-provider/types/flat-connection-provider-maps.type';
import { computeFlatEntityMapsFromRows } from 'src/engine/metadata-modules/flat-entity/utils/compute-flat-entity-maps-from-rows.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';

const FLAT_CONNECTION_PROVIDER_ROWS_REQUIREMENT = {
  connectionProvider: true,
  application: ['id', 'universalIdentifier', 'deletedAt'],
} as const;

@Injectable()
@WorkspaceCache('flatConnectionProviderMaps', { packingPonderation: 1 })
export class WorkspaceFlatConnectionProviderMapCacheService extends MetadataFlatEntityMapsCacheProvider<'connectionProvider'> {
  override readonly rowsRequirement = FLAT_CONNECTION_PROVIDER_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_CONNECTION_PROVIDER_ROWS_REQUIREMENT
  >): FlatConnectionProviderMaps {
    return computeFlatEntityMapsFromRows({
      metadataName: 'connectionProvider',
      rows,
      excludeDeletedApplications: true,
    });
  }
}
