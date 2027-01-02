import { Injectable } from '@nestjs/common';

import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';

import { type FlatPageLayoutFilterMaps } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter-maps.type';
import { transformPageLayoutFilterEntityToFlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/utils/transform-page-layout-filter-entity-to-flat-page-layout-filter.util';
import { computeFlatEntityMapsFromRows } from 'src/engine/metadata-modules/flat-entity/utils/compute-flat-entity-maps-from-rows.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';

const FLAT_PAGE_LAYOUT_FILTER_ROWS_REQUIREMENT = {
  pageLayoutFilter: true,
  application: ['id', 'universalIdentifier'],
  pageLayout: ['id', 'universalIdentifier'],
  fieldMetadata: ['id', 'universalIdentifier'],
  objectMetadata: ['id', 'universalIdentifier'],
} as const;

@Injectable()
@WorkspaceCache('flatPageLayoutFilterMaps', { packingPonderation: 1 })
export class WorkspaceFlatPageLayoutFilterMapCacheService extends MetadataFlatEntityMapsCacheProvider<'pageLayoutFilter'> {
  override readonly rowsRequirement = FLAT_PAGE_LAYOUT_FILTER_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_PAGE_LAYOUT_FILTER_ROWS_REQUIREMENT
  >): FlatPageLayoutFilterMaps {
    return computeFlatEntityMapsFromRows({
      metadataName: 'pageLayoutFilter',
      rows,
      toFlatEntity: transformPageLayoutFilterEntityToFlatPageLayoutFilter,
    });
  }
}
