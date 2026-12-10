import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatPageLayoutTabMaps } from 'src/engine/metadata-modules/flat-page-layout-tab/types/flat-page-layout-tab-maps.type';
import {
  PageLayoutTabException,
  PageLayoutTabExceptionCode,
  PageLayoutTabExceptionMessageKey,
  generatePageLayoutTabExceptionMessage,
} from 'src/engine/metadata-modules/page-layout-tab/exceptions/page-layout-tab.exception';

export const findFlatPageLayoutTabByIdOrThrow = ({
  id,
  flatPageLayoutTabMaps,
}: {
  id: string;
  flatPageLayoutTabMaps: FlatPageLayoutTabMaps;
}) => {
  const flatTab = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: id,
    flatEntityMaps: flatPageLayoutTabMaps,
  });

  if (!isDefined(flatTab) || isDefined(flatTab.deletedAt)) {
    throw new PageLayoutTabException(
      generatePageLayoutTabExceptionMessage(
        PageLayoutTabExceptionMessageKey.PAGE_LAYOUT_TAB_NOT_FOUND,
        id,
      ),
      PageLayoutTabExceptionCode.PAGE_LAYOUT_TAB_NOT_FOUND,
    );
  }

  return flatTab;
};
