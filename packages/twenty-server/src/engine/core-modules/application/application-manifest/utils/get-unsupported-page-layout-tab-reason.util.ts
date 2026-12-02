import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatPageLayoutTab } from 'src/engine/metadata-modules/flat-page-layout-tab/types/flat-page-layout-tab.type';

export const getUnsupportedPageLayoutTabReason = ({
  flatPageLayoutTab,
  allFlatEntityMaps,
}: {
  flatPageLayoutTab: Pick<
    FlatPageLayoutTab,
    'pageLayoutUniversalIdentifier' | 'conditionalAvailability'
  >;
  allFlatEntityMaps: Pick<AllFlatEntityMaps, 'flatPageLayoutMaps'>;
}): string | undefined => {
  if (
    !isDefined(
      allFlatEntityMaps.flatPageLayoutMaps.byUniversalIdentifier[
        flatPageLayoutTab.pageLayoutUniversalIdentifier
      ],
    )
  ) {
    return 'page layout tab on a page layout that does not exist';
  }

  if (isDefined(flatPageLayoutTab.conditionalAvailability)) {
    return 'page layout tab with a conditional availability tree';
  }

  return undefined;
};
