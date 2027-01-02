import { Injectable } from '@nestjs/common';

import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';

import { type FlatTimelineActivityTypeMaps } from 'src/engine/metadata-modules/flat-timeline-activity-type/types/flat-timeline-activity-type-maps.type';
import { computeFlatEntityMapsFromRows } from 'src/engine/metadata-modules/flat-entity/utils/compute-flat-entity-maps-from-rows.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';

const FLAT_TIMELINE_ACTIVITY_TYPE_ROWS_REQUIREMENT = {
  timelineActivityType: true,
  application: ['id', 'universalIdentifier', 'deletedAt'],
} as const;

@Injectable()
@WorkspaceCache('flatTimelineActivityTypeMaps', { packingPonderation: 1 })
export class WorkspaceFlatTimelineActivityTypeMapCacheService extends MetadataFlatEntityMapsCacheProvider<'timelineActivityType'> {
  override readonly rowsRequirement =
    FLAT_TIMELINE_ACTIVITY_TYPE_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_TIMELINE_ACTIVITY_TYPE_ROWS_REQUIREMENT
  >): FlatTimelineActivityTypeMaps {
    return computeFlatEntityMapsFromRows({
      metadataName: 'timelineActivityType',
      rows,
      excludeDeletedApplications: true,
    });
  }
}
