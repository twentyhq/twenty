import { isDefined } from 'twenty-shared/utils';

import { type FlatPageLayoutFilterMaps } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter-maps.type';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';

export const reconstructFlatPageLayoutFilters = ({
  pageLayoutId,
  flatPageLayoutFilterMaps,
}: {
  pageLayoutId: string;
  flatPageLayoutFilterMaps: FlatPageLayoutFilterMaps;
}): FlatPageLayoutFilter[] =>
  Object.values(flatPageLayoutFilterMaps.byUniversalIdentifier)
    .filter(isDefined)
    .filter(
      (filter) =>
        filter.pageLayoutId === pageLayoutId && !isDefined(filter.deletedAt),
    )
    .sort(
      (a, b) =>
        (a.position ?? 0) - (b.position ?? 0) || a.id.localeCompare(b.id),
    );
