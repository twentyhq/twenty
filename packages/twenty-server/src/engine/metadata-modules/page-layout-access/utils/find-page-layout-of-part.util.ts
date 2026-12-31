import { isNonEmptyString } from '@sniptt/guards';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatPageLayout } from 'src/engine/metadata-modules/flat-page-layout/types/flat-page-layout.type';
import {
  type OverridableFlatEntity,
  resolveEffectiveFlatEntityProperty,
} from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';

type PageLayoutReference = {
  pageLayoutId?: unknown;
};

type PageLayoutPart = OverridableFlatEntity &
  PageLayoutReference & {
    pageLayoutTabId?: unknown;
    pageLayoutFilterId?: unknown;
  };

type PageLayoutPartMaps = Pick<
  AllFlatEntityMaps,
  'flatPageLayoutMaps' | 'flatPageLayoutTabMaps' | 'flatPageLayoutFilterMaps'
>;

const findPageLayoutReference = ({
  part,
  flatPageLayoutTabMaps,
  flatPageLayoutFilterMaps,
}: {
  part: PageLayoutPart;
} & PageLayoutPartMaps): PageLayoutReference | undefined => {
  if (isNonEmptyString(part.pageLayoutTabId)) {
    const pageLayoutTabId = resolveEffectiveFlatEntityProperty({
      metadataName: 'pageLayoutWidget',
      flatEntity: part,
      property: 'pageLayoutTabId',
    });

    return isNonEmptyString(pageLayoutTabId)
      ? findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: pageLayoutTabId,
          flatEntityMaps: flatPageLayoutTabMaps,
        })
      : undefined;
  }

  if (isNonEmptyString(part.pageLayoutFilterId)) {
    return findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: part.pageLayoutFilterId,
      flatEntityMaps: flatPageLayoutFilterMaps,
    });
  }

  return part;
};

export const findPageLayoutOfPart = ({
  part,
  ...maps
}: {
  part: PageLayoutPart;
} & PageLayoutPartMaps): FlatPageLayout | undefined => {
  const pageLayoutId = findPageLayoutReference({ part, ...maps })?.pageLayoutId;

  return isNonEmptyString(pageLayoutId)
    ? findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: pageLayoutId,
        flatEntityMaps: maps.flatPageLayoutMaps,
      })
    : undefined;
};
