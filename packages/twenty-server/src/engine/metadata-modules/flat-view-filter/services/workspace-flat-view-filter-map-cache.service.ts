import { Injectable } from '@nestjs/common';

import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';

import { type FlatViewFilterMaps } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter-maps.type';
import { fromViewFilterEntityToFlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/utils/from-view-filter-entity-to-flat-view-filter.util';
import { computeFlatEntityMapsFromRows } from 'src/engine/metadata-modules/flat-entity/utils/compute-flat-entity-maps-from-rows.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';

const FLAT_VIEW_FILTER_ROWS_REQUIREMENT = {
  viewFilter: true,
  application: ['id', 'universalIdentifier'],
  fieldMetadata: ['id', 'universalIdentifier'],
  viewFilterGroup: ['id', 'universalIdentifier'],
  view: ['id', 'universalIdentifier'],
} as const;

@Injectable()
@WorkspaceCache('flatViewFilterMaps', { packingPonderation: 1 })
export class WorkspaceFlatViewFilterMapCacheService extends MetadataFlatEntityMapsCacheProvider<'viewFilter'> {
  override readonly rowsRequirement = FLAT_VIEW_FILTER_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_VIEW_FILTER_ROWS_REQUIREMENT
  >): FlatViewFilterMaps {
    return computeFlatEntityMapsFromRows({
      metadataName: 'viewFilter',
      rows,
      toFlatEntity: fromViewFilterEntityToFlatViewFilter,
    });
  }
}
