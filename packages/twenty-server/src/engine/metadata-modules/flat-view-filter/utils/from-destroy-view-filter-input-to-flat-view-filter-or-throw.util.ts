import { t } from '@lingui/core/macro';
import {
  extractAndSanitizeObjectStringFields,
  isDefined,
} from 'twenty-shared/utils';

import { type FlatViewFilterMaps } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatViewVisibleToCaller } from 'src/engine/metadata-modules/flat-view/utils/find-flat-view-visible-to-caller.util';
import { type FlatViewMaps } from 'src/engine/metadata-modules/flat-view/types/flat-view-maps.type';
import { type DestroyViewFilterInput } from 'src/engine/metadata-modules/view-filter/dtos/inputs/destroy-view-filter.input';
import {
  ViewFilterException,
  ViewFilterExceptionCode,
} from 'src/engine/metadata-modules/view-filter/exceptions/view-filter.exception';
import { type UniversalFlatViewFilter } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-filter.type';

export const fromDestroyViewFilterInputToFlatViewFilterOrThrow = ({
  destroyViewFilterInput,
  flatViewFilterMaps,
  flatViewMaps,
}: {
  destroyViewFilterInput: DestroyViewFilterInput;
  flatViewFilterMaps: FlatViewFilterMaps;
  flatViewMaps: FlatViewMaps;
}): UniversalFlatViewFilter => {
  const { id: viewFilterId } = extractAndSanitizeObjectStringFields(
    destroyViewFilterInput,
    ['id'],
  );

  const existingFlatViewFilterToDestroy = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: viewFilterId,
    flatEntityMaps: flatViewFilterMaps,
  });

  if (
    !isDefined(existingFlatViewFilterToDestroy) ||
    !isDefined(
      findFlatViewVisibleToCaller({
        viewId: existingFlatViewFilterToDestroy.viewId,
        flatViewMaps,
      }),
    )
  ) {
    throw new ViewFilterException(
      t`View filter to destroy not found`,
      ViewFilterExceptionCode.VIEW_FILTER_NOT_FOUND,
    );
  }

  return existingFlatViewFilterToDestroy;
};
