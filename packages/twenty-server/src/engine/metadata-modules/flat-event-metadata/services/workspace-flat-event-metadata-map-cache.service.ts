import { Injectable } from '@nestjs/common';

import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';

import { type FlatEventMetadataMaps } from 'src/engine/metadata-modules/flat-event-metadata/types/flat-event-metadata-maps.type';
import { computeFlatEntityMapsFromRows } from 'src/engine/metadata-modules/flat-entity/utils/compute-flat-entity-maps-from-rows.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';

const FLAT_EVENT_METADATA_ROWS_REQUIREMENT = {
  eventMetadata: true,
  application: ['id', 'universalIdentifier', 'deletedAt'],
} as const;

@Injectable()
@WorkspaceCache('flatEventMetadataMaps', { packingPonderation: 1 })
export class WorkspaceFlatEventMetadataMapCacheService extends MetadataFlatEntityMapsCacheProvider<'eventMetadata'> {
  override readonly rowsRequirement = FLAT_EVENT_METADATA_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_EVENT_METADATA_ROWS_REQUIREMENT
  >): FlatEventMetadataMaps {
    return computeFlatEntityMapsFromRows({
      metadataName: 'eventMetadata',
      rows,
      excludeDeletedApplications: true,
    });
  }
}
