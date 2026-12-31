import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatPageLayout } from 'src/engine/metadata-modules/flat-page-layout/types/flat-page-layout.type';

export type PageLayoutPartReference = {
  pageLayoutId?: unknown;
  pageLayoutTabId?: unknown;
  pageLayoutFilterId?: unknown;
};

export const findPageLayoutOfPart = ({
  part,
  flatPageLayoutMaps,
  flatPageLayoutTabMaps,
  flatPageLayoutFilterMaps,
}: {
  part: PageLayoutPartReference;
} & Pick<
  AllFlatEntityMaps,
  'flatPageLayoutMaps' | 'flatPageLayoutTabMaps' | 'flatPageLayoutFilterMaps'
>): FlatPageLayout | undefined => {
  const parent = isNonEmptyString(part.pageLayoutTabId)
    ? findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: part.pageLayoutTabId,
        flatEntityMaps: flatPageLayoutTabMaps,
      })
    : isNonEmptyString(part.pageLayoutFilterId)
      ? findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: part.pageLayoutFilterId,
          flatEntityMaps: flatPageLayoutFilterMaps,
        })
      : part;

  return isDefined(parent) && isNonEmptyString(parent.pageLayoutId)
    ? findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: parent.pageLayoutId,
        flatEntityMaps: flatPageLayoutMaps,
      })
    : undefined;
};
