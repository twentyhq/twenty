import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { isPrivatableEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-visible-to-caller.util';

export const findFlatViewVisibleToCaller = ({
  viewId,
  flatViewMaps,
}: {
  viewId: string;
  flatViewMaps: FlatEntityMaps<FlatView>;
}): FlatView | undefined => {
  const flatView = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: viewId,
    flatEntityMaps: flatViewMaps,
  });

  return isDefined(flatView) &&
    isPrivatableEntityVisibleToCaller({ privatableEntity: flatView })
    ? flatView
    : undefined;
};
