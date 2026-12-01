import { t } from '@lingui/core/macro';
import {
  extractAndSanitizeObjectStringFields,
  isDefined,
} from 'twenty-shared/utils';

import { type FlatPageLayoutFilterMaps } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';
import {
  PageLayoutFilterException,
  PageLayoutFilterExceptionCode,
} from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';

export type DestroyPageLayoutFilterInput = {
  id: string;
};

export const fromDestroyPageLayoutFilterInputToFlatPageLayoutFilterOrThrow = ({
  destroyPageLayoutFilterInput,
  flatPageLayoutFilterMaps,
}: {
  destroyPageLayoutFilterInput: DestroyPageLayoutFilterInput;
  flatPageLayoutFilterMaps: FlatPageLayoutFilterMaps;
}): FlatPageLayoutFilter => {
  const { id: pageLayoutFilterId } = extractAndSanitizeObjectStringFields(
    destroyPageLayoutFilterInput,
    ['id'],
  );

  const existingFlatPageLayoutFilterToDestroy =
    findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: pageLayoutFilterId,
      flatEntityMaps: flatPageLayoutFilterMaps,
    });

  if (!isDefined(existingFlatPageLayoutFilterToDestroy)) {
    throw new PageLayoutFilterException(
      t`Page layout filter to destroy not found`,
      PageLayoutFilterExceptionCode.PAGE_LAYOUT_FILTER_NOT_FOUND,
    );
  }

  return existingFlatPageLayoutFilterToDestroy;
};
