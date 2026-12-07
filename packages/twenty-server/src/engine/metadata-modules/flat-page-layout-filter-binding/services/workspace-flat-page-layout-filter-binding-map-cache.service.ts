import { Injectable } from '@nestjs/common';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatPageLayoutFilterBindingMaps } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/types/flat-page-layout-filter-binding-maps.type';
import { transformPageLayoutFilterBindingEntityToFlatPageLayoutFilterBinding } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/utils/transform-page-layout-filter-binding-entity-to-flat-page-layout-filter-binding.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';
import { createIdToUniversalIdentifierMap } from 'src/engine/workspace-cache/utils/create-id-to-universal-identifier-map.util';
import { addFlatEntityToFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/utils/add-flat-entity-to-flat-entity-maps-through-mutation-or-throw.util';

const FLAT_PAGE_LAYOUT_FILTER_BINDING_ROWS_REQUIREMENT = {
  pageLayoutFilterBinding: true,
  application: ['id', 'universalIdentifier'],
  pageLayoutFilter: ['id', 'universalIdentifier'],
  pageLayoutWidget: ['id', 'universalIdentifier'],
  fieldMetadata: ['id', 'universalIdentifier'],
} as const;

@Injectable()
@WorkspaceCache('flatPageLayoutFilterBindingMaps', { packingPonderation: 1 })
export class WorkspaceFlatPageLayoutFilterBindingMapCacheService extends MetadataFlatEntityMapsCacheProvider<'pageLayoutFilterBinding'> {
  override readonly rowsRequirement =
    FLAT_PAGE_LAYOUT_FILTER_BINDING_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_PAGE_LAYOUT_FILTER_BINDING_ROWS_REQUIREMENT
  >): FlatPageLayoutFilterBindingMaps {
    const {
      pageLayoutFilterBinding: pageLayoutFilterBindings,
      application: applications,
      pageLayoutFilter: pageLayoutFilters,
      pageLayoutWidget: pageLayoutWidgets,
      fieldMetadata: fieldMetadatas,
    } = rows;

    const applicationIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(applications);
    const pageLayoutFilterIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(pageLayoutFilters);
    const pageLayoutWidgetIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(pageLayoutWidgets);
    const fieldMetadataIdToUniversalIdentifierMap =
      createIdToUniversalIdentifierMap(fieldMetadatas);

    const flatPageLayoutFilterBindingMaps: FlatPageLayoutFilterBindingMaps = {
      ...createEmptyFlatEntityMaps(),
      bindingUniversalIdentifiersByFilterId: {},
    };

    for (const pageLayoutFilterBindingEntity of pageLayoutFilterBindings) {
      const flatPageLayoutFilterBinding =
        transformPageLayoutFilterBindingEntityToFlatPageLayoutFilterBinding({
          entity: pageLayoutFilterBindingEntity,
          applicationIdToUniversalIdentifierMap,
          pageLayoutFilterIdToUniversalIdentifierMap,
          pageLayoutWidgetIdToUniversalIdentifierMap,
          fieldMetadataIdToUniversalIdentifierMap,
        });

      const { pageLayoutFilterId, universalIdentifier } =
        flatPageLayoutFilterBinding;

      (flatPageLayoutFilterBindingMaps.bindingUniversalIdentifiersByFilterId[
        pageLayoutFilterId
      ] ??= []).push(universalIdentifier);
      addFlatEntityToFlatEntityMapsThroughMutationOrThrow({
        flatEntity: flatPageLayoutFilterBinding,
        flatEntityMapsToMutate: flatPageLayoutFilterBindingMaps,
      });
    }

    return flatPageLayoutFilterBindingMaps;
  }
}
