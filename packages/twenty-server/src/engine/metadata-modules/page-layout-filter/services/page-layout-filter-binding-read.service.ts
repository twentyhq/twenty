import { Injectable } from '@nestjs/common';

import groupBy from 'lodash.groupby';
import {
  fromArrayToUniqueKeyRecord,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { validatePageLayoutFilterBindingTarget } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/validators/utils/validate-page-layout-filter-binding-target.util';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { type PageLayoutFilterBindingDTO } from 'src/engine/metadata-modules/page-layout-filter/dtos/page-layout-filter-binding.dto';
import { getPageLayoutFilterBindings } from 'src/engine/metadata-modules/page-layout-filter/utils/get-page-layout-filter-bindings.util';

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

    const { flatPageLayoutFilterBindingMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatPageLayoutFilterBindingMaps'],
        },
      );
    const bindings = getPageLayoutFilterBindings({
      filterIds: filters.map(({ id }) => id),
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

    const flatEntityMaps = {
      ...targetMaps,
      flatPageLayoutFilterMaps: {
        byUniversalIdentifier: fromArrayToUniqueKeyRecord({
          array: filters,
          uniqueKey: 'universalIdentifier',
        }),
      },
    };

    return groupBy(
      bindings
        .filter(
          (binding) =>
            !isDefined(
              validatePageLayoutFilterBindingTarget({
                binding,
                flatEntityMaps,
              }),
            ),
        )
        .sort((first, second) =>
          first.pageLayoutWidgetId.localeCompare(second.pageLayoutWidgetId),
        ),
      'pageLayoutFilterId',
    );
  }
}
