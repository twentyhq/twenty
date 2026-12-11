import { isDefined } from 'twenty-shared/utils';

import { type FlatPageLayoutFilterBindingMaps } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/types/flat-page-layout-filter-binding-maps.type';
import { type FlatPageLayoutFilterBinding } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/types/flat-page-layout-filter-binding.type';

export const getPageLayoutFilterBindings = ({
  flatPageLayoutFilterBindingMaps,
  filterIds,
}: {
  flatPageLayoutFilterBindingMaps: Pick<
    FlatPageLayoutFilterBindingMaps,
    'byUniversalIdentifier'
  > &
    Partial<
      Pick<
        FlatPageLayoutFilterBindingMaps,
        'bindingUniversalIdentifiersByFilterId'
      >
    >;
  filterIds: string[];
}): FlatPageLayoutFilterBinding[] => {
  const { bindingUniversalIdentifiersByFilterId, byUniversalIdentifier } =
    flatPageLayoutFilterBindingMaps;

  if (!isDefined(bindingUniversalIdentifiersByFilterId)) {
    const requestedFilterIds = new Set(filterIds);

    return Object.values(byUniversalIdentifier)
      .filter(isDefined)
      .filter(
        (binding) =>
          requestedFilterIds.has(binding.pageLayoutFilterId) &&
          !isDefined(binding.deletedAt),
      );
  }

  return filterIds.flatMap((filterId) =>
    (bindingUniversalIdentifiersByFilterId[filterId] ?? [])
      .map((universalIdentifier) => byUniversalIdentifier[universalIdentifier])
      .filter(isDefined)
      .filter((binding) => !isDefined(binding.deletedAt)),
  );
};
