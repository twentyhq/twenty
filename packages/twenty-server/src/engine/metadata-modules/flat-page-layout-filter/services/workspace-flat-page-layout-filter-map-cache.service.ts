import { Injectable } from '@nestjs/common';

import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatPageLayoutFilterMaps } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter-maps.type';
import { transformPageLayoutFilterEntityToFlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/utils/transform-page-layout-filter-entity-to-flat-page-layout-filter.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';
import { createIdToUniversalIdentifierMap } from 'src/engine/workspace-cache/utils/create-id-to-universal-identifier-map.util';
import { addFlatEntityToFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/utils/add-flat-entity-to-flat-entity-maps-through-mutation-or-throw.util';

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
    const {
      pageLayoutFilter: pageLayoutFilters,
      application: applications,
      pageLayout: pageLayouts,
      fieldMetadata: fieldMetadatas,
      objectMetadata: objectMetadatas,
    } = rows;

    const applicationIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(applications);
    const pageLayoutIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(pageLayouts);
    const fieldMetadataIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(fieldMetadatas);
    const objectMetadataIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(objectMetadatas);

    const flatPageLayoutFilterMaps = createEmptyFlatEntityMaps();

    for (const pageLayoutFilterEntity of pageLayoutFilters) {
      const flatPageLayoutFilter =
        transformPageLayoutFilterEntityToFlatPageLayoutFilter({
          entity: pageLayoutFilterEntity,
          applicationIdToUniversalIdentifierMap,
          pageLayoutIdToUniversalIdentifierMap,
          fieldMetadataIdToUniversalIdentifierMap,
          objectMetadataIdToUniversalIdentifierMap,
        });

      addFlatEntityToFlatEntityMapsThroughMutationOrThrow({
        flatEntity: flatPageLayoutFilter,
        flatEntityMapsToMutate: flatPageLayoutFilterMaps,
      });
    }

    return flatPageLayoutFilterMaps;
  }
}
