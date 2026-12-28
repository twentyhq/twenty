import { t } from '@lingui/core/macro';
import {
  extractAndSanitizeObjectStringFields,
  isDefined,
} from 'twenty-shared/utils';

import { type FlatViewSortMaps } from 'src/engine/metadata-modules/flat-view-sort/types/flat-view-sort-maps.type';
import { type DestroyViewSortInput } from 'src/engine/metadata-modules/view-sort/dtos/inputs/destroy-view-sort.input';
import {
  ViewSortException,
  ViewSortExceptionCode,
} from 'src/engine/metadata-modules/view-sort/exceptions/view-sort.exception';
import { findActiveFlatEntityById } from 'src/engine/metadata-modules/overrides/utils/find-active-flat-entity-by-id.util';
import { type FlatViewSort } from 'src/engine/metadata-modules/flat-view-sort/types/flat-view-sort.type';

export const fromDestroyViewSortInputToFlatViewSortOrThrow = ({
  destroyViewSortInput,
  flatViewSortMaps,
}: {
  destroyViewSortInput: DestroyViewSortInput;
  flatViewSortMaps: FlatViewSortMaps;
}): FlatViewSort => {
  const { id: viewSortId } = extractAndSanitizeObjectStringFields(
    destroyViewSortInput,
    ['id'],
  );

  const existingFlatViewSortToDestroy = findActiveFlatEntityById({
    metadataName: 'viewSort',
    flatEntityId: viewSortId,
    flatEntityMaps: flatViewSortMaps,
  });

  if (!isDefined(existingFlatViewSortToDestroy)) {
    throw new ViewSortException(
      t`View sort not found`,
      ViewSortExceptionCode.VIEW_SORT_NOT_FOUND,
    );
  }

  return existingFlatViewSortToDestroy;
};
