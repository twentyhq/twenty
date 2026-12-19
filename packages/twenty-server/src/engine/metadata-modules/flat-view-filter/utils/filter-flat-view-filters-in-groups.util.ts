import { isDefined } from 'twenty-shared/utils';

import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';

export const filterFlatViewFiltersInGroups = ({
  flatViewFilters,
  viewFilterGroupIds,
}: {
  flatViewFilters: FlatViewFilter[];
  viewFilterGroupIds: Set<string>;
}): FlatViewFilter[] =>
  flatViewFilters.filter((flatViewFilter) => {
    const viewFilterGroupId = resolveEffectiveFlatEntityProperty({
      metadataName: 'viewFilter',
      flatEntity: flatViewFilter,
      property: 'viewFilterGroupId',
    });

    return (
      isDefined(viewFilterGroupId) && viewFilterGroupIds.has(viewFilterGroupId)
    );
  });
