import { isDefined } from 'twenty-shared/utils';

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
  flatPageLayoutFilterMaps,
}: {
  pageLayoutId: string;
  flatPageLayoutFilterMaps: Pick<
    FlatPageLayoutFilterMaps,
    'byUniversalIdentifier'
  >;
}): FlatPageLayoutFilter[] =>
  Object.values(flatPageLayoutFilterMaps.byUniversalIdentifier)
    .filter(isDefined)
    .filter(
      (filter) =>
        filter.pageLayoutId === pageLayoutId && !isDefined(filter.deletedAt),
    )
    .sort(
      (a, b) =>
        getEffectivePosition(a) - getEffectivePosition(b) ||
        a.id.localeCompare(b.id),
    );
