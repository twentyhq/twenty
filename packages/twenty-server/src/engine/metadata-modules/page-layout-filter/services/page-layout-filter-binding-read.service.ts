import { Injectable } from '@nestjs/common';

import groupBy from 'lodash.groupby';
import {
  fromArrayToUniqueKeyRecord,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';
import { type PageLayoutFilterBindingDTO } from 'src/engine/metadata-modules/page-layout-filter/dtos/page-layout-filter-binding.dto';
import { getActivePageLayoutFilterBindingsWithValidTarget } from 'src/engine/metadata-modules/page-layout-filter/utils/get-active-page-layout-filter-bindings-with-valid-target.util';

@Injectable()
export class PageLayoutFilterBindingReadService {
  constructor(
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {}

  async findByFilters({
    workspaceId,
    filters,
  }: {
    workspaceId: string;
    filters: FlatPageLayoutFilter[];
  }): Promise<Record<string, PageLayoutFilterBindingDTO[]>> {
    if (!isNonEmptyArray(filters)) {
      return {};
    }

    const { flatPageLayoutFilterBindingMaps, ...targetMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatPageLayoutFilterBindingMaps',
            'flatPageLayoutWidgetMaps',
            'flatPageLayoutTabMaps',
            'flatFieldMetadataMaps',
          ],
        },
      );

    return groupBy(
      getActivePageLayoutFilterBindingsWithValidTarget({
        filterIds: filters.map(({ id }) => id),
        flatPageLayoutFilterBindingMaps,
        flatEntityMaps: {
          ...targetMaps,
          flatPageLayoutFilterMaps: {
            byUniversalIdentifier: fromArrayToUniqueKeyRecord({
              array: filters,
              uniqueKey: 'universalIdentifier',
            }),
          },
        },
      }).sort((first, second) =>
        first.pageLayoutWidgetId.localeCompare(second.pageLayoutWidgetId),
      ),
      'pageLayoutFilterId',
    );
  }
}
