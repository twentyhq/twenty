import { Injectable } from '@nestjs/common';

import { IsNull } from 'typeorm';

import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';

import { type FlatWebhookMaps } from 'src/engine/metadata-modules/flat-webhook/types/flat-webhook-maps.type';
import { computeFlatEntityMapsFromRows } from 'src/engine/metadata-modules/flat-entity/utils/compute-flat-entity-maps-from-rows.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';

const FLAT_WEBHOOK_ROWS_REQUIREMENT = {
  webhook: { columns: true, where: { deletedAt: IsNull() } },
  application: ['id', 'universalIdentifier', 'deletedAt'],
} as const;

@Injectable()
@WorkspaceCache('flatWebhookMaps', { packingPonderation: 1 })
export class WorkspaceFlatWebhookMapCacheService extends MetadataFlatEntityMapsCacheProvider<'webhook'> {
  override readonly rowsRequirement = FLAT_WEBHOOK_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_WEBHOOK_ROWS_REQUIREMENT
  >): FlatWebhookMaps {
    return computeFlatEntityMapsFromRows({
      metadataName: 'webhook',
      rows,
      excludeDeletedApplications: true,
    });
  }
}
