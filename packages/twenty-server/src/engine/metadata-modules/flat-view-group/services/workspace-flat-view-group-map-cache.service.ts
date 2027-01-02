import { Injectable } from '@nestjs/common';

import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';

import { FlatViewGroupMaps } from 'src/engine/metadata-modules/flat-view-group/types/flat-view-group-maps.type';
import { computeFlatEntityMapsFromRows } from 'src/engine/metadata-modules/flat-entity/utils/compute-flat-entity-maps-from-rows.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';

const FLAT_VIEW_GROUP_ROWS_REQUIREMENT = {
  viewGroup: true,
  application: ['id', 'universalIdentifier'],
  view: ['id', 'universalIdentifier'],
} as const;

@Injectable()
@WorkspaceCache('flatViewGroupMaps', { packingPonderation: 2 })
export class WorkspaceFlatViewGroupMapCacheService extends MetadataFlatEntityMapsCacheProvider<'viewGroup'> {
  override readonly rowsRequirement = FLAT_VIEW_GROUP_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_VIEW_GROUP_ROWS_REQUIREMENT
  >): FlatViewGroupMaps {
    return computeFlatEntityMapsFromRows({
      metadataName: 'viewGroup',
      rows,
    });
  }
}
