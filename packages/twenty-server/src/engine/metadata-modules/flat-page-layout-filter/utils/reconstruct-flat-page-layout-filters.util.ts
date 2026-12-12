import { isDefined } from 'twenty-shared/utils';

import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatPageLayoutFilterMaps } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter-maps.type';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';

const getEffectivePosition = (filter: FlatPageLayoutFilter): number =>
  resolveEffectiveFlatEntityProperty({
    metadataName: 'pageLayoutFilter',
    flatEntity: filter,
    property: 'position',
  });

export const reconstructFlatPageLayoutFilters = ({
  pageLayoutId,
  filterIds,
  flatPageLayoutFilterMaps,
}: {
  pageLayoutId: string;
  filterIds?: string[];
  flatPageLayoutFilterMaps: Pick<
    FlatPageLayoutFilterMaps,
    'byUniversalIdentifier' | 'universalIdentifierById'
  >;
}): FlatPageLayoutFilter[] => {
  // Layout cache entries written before the inverse relation lack filterIds.
  const filters = isDefined(filterIds)
    ? findManyFlatEntityByIdInFlatEntityMaps({
        flatEntityIds: filterIds,
        flatEntityMaps: flatPageLayoutFilterMaps,
      })
    : Object.values(flatPageLayoutFilterMaps.byUniversalIdentifier).filter(
        isDefined,
      );

  return filters
    .filter(
      (filter) =>
        filter.pageLayoutId === pageLayoutId && !isDefined(filter.deletedAt),
    )
    .sort(
      (a, b) =>
        getEffectivePosition(a) - getEffectivePosition(b) ||
        a.id.localeCompare(b.id),
    );
};
