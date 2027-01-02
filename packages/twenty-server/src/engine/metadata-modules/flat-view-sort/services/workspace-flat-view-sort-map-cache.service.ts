import { Injectable } from '@nestjs/common';

import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';

import { computeFlatEntityMapsFromRows } from 'src/engine/metadata-modules/flat-entity/utils/compute-flat-entity-maps-from-rows.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { FlatViewSortMaps } from 'src/engine/metadata-modules/flat-view-sort/types/flat-view-sort-maps.type';
import { fromViewSortEntityToFlatViewSort } from 'src/engine/metadata-modules/flat-view-sort/utils/from-view-sort-entity-to-flat-view-sort.util';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';

const FLAT_VIEW_SORT_ROWS_REQUIREMENT = {
  viewSort: true,
  application: ['id', 'universalIdentifier'],
  view: ['id', 'universalIdentifier'],
  fieldMetadata: ['id', 'universalIdentifier'],
} as const;

@Injectable()
@WorkspaceCache('flatViewSortMaps', { packingPonderation: 1 })
export class WorkspaceFlatViewSortMapCacheService extends MetadataFlatEntityMapsCacheProvider<'viewSort'> {
  override readonly rowsRequirement = FLAT_VIEW_SORT_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_VIEW_SORT_ROWS_REQUIREMENT
  >): FlatViewSortMaps {
    return computeFlatEntityMapsFromRows({
      metadataName: 'viewSort',
      rows,
      toFlatEntity: fromViewSortEntityToFlatViewSort,
    });
  }
}
