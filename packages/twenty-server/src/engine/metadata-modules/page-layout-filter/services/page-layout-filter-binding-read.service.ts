import { Injectable } from '@nestjs/common';

import groupBy from 'lodash.groupby';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { type PageLayoutFilterBindingDTO } from 'src/engine/metadata-modules/page-layout-filter/dtos/page-layout-filter-binding.dto';
import { type PageLayoutFilterDTO } from 'src/engine/metadata-modules/page-layout-filter/dtos/page-layout-filter.dto';
import { getPageLayoutFilterBindings } from 'src/engine/metadata-modules/page-layout-filter/utils/get-page-layout-filter-bindings.util';
import { isActivePageLayoutFilterBinding } from 'src/engine/metadata-modules/page-layout-filter/utils/is-active-page-layout-filter-binding.util';

@Injectable()
export class PageLayoutFilterBindingReadService {
  constructor(
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {}

  async findByFilters({
    workspaceId,
    pageLayoutId,
    filters,
  }: {
    workspaceId: string;
    pageLayoutId: string;
    filters: Pick<PageLayoutFilterDTO, 'id' | 'type'>[];
  }): Promise<Record<string, PageLayoutFilterBindingDTO[]>> {
    if (!isNonEmptyArray(filters)) {
      return {};
    }

    const filterTypeById = new Map(filters.map(({ id, type }) => [id, type]));
    const { flatPageLayoutFilterBindingMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatPageLayoutFilterBindingMaps'],
        },
      );
    const bindings = getPageLayoutFilterBindings({
      filterIds: Array.from(filterTypeById.keys()),
      flatPageLayoutFilterBindingMaps,
    })
      .map((flatEntity) =>
        resolveEffectiveFlatEntity({
          metadataName: 'pageLayoutFilterBinding',
          flatEntity,
        }),
      )
      .filter((binding) => binding.isActive);

    if (!isNonEmptyArray(bindings)) {
      return {};
    }

    const targetMaps =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatPageLayoutWidgetMaps',
            'flatPageLayoutTabMaps',
            'flatFieldMetadataMaps',
          ],
        },
      );

    return groupBy(
      bindings
        .filter((binding) => {
          const type = filterTypeById.get(binding.pageLayoutFilterId);

          return (
            isDefined(type) &&
            isActivePageLayoutFilterBinding({
              binding,
              filter: { pageLayoutId, type },
              ...targetMaps,
            })
          );
        })
        .sort((first, second) =>
          first.pageLayoutWidgetId.localeCompare(second.pageLayoutWidgetId),
        ),
      'pageLayoutFilterId',
    );
  }
}
