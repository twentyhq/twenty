import { isDefined } from 'twenty-shared/utils';

import { type FlatPageLayoutFilterBindingMaps } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/types/flat-page-layout-filter-binding-maps.type';
import { type FlatPageLayoutFilterBinding } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/types/flat-page-layout-filter-binding.type';

export const getPageLayoutFilterBindings = ({
  flatPageLayoutFilterBindingMaps,
  filterIds,
}: {
  flatPageLayoutFilterBindingMaps: Pick<
    FlatPageLayoutFilterBindingMaps,
    'bindingUniversalIdentifiersByFilterId' | 'byUniversalIdentifier'
  >;
  filterIds: string[];
}): FlatPageLayoutFilterBinding[] => {
  const { bindingUniversalIdentifiersByFilterId, byUniversalIdentifier } =
    flatPageLayoutFilterBindingMaps;

  return filterIds.flatMap((filterId) =>
    (bindingUniversalIdentifiersByFilterId[filterId] ?? [])
      .map((universalIdentifier) => byUniversalIdentifier[universalIdentifier])
      .filter(isDefined)
      .filter((binding) => !isDefined(binding.deletedAt)),
  );
};
