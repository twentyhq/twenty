import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatViewField } from 'src/engine/metadata-modules/flat-view-field/types/flat-view-field.type';
import { type FlatViewFilterGroup } from 'src/engine/metadata-modules/flat-view-filter-group/types/flat-view-filter-group.type';
import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import { type FlatViewGroup } from 'src/engine/metadata-modules/flat-view-group/types/flat-view-group.type';
import { type FlatViewSort } from 'src/engine/metadata-modules/flat-view-sort/types/flat-view-sort.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';

type FlatViewChildByIdsKey = {
  viewFieldIds: FlatViewField;
  viewFilterGroupIds: FlatViewFilterGroup;
  viewFilterIds: FlatViewFilter;
  viewGroupIds: FlatViewGroup;
  viewSortIds: FlatViewSort;
};

export const findManyFlatViewChildrenByViewId = <
  TFlatViewChildIdsKey extends keyof FlatViewChildByIdsKey,
>({
  viewId,
  flatViewMaps,
  flatViewChildMaps,
  flatViewChildIdsKey,
}: {
  viewId: string;
  flatViewMaps: FlatEntityMaps<FlatView>;
  flatViewChildMaps: FlatEntityMaps<
    FlatViewChildByIdsKey[TFlatViewChildIdsKey]
  >;
  flatViewChildIdsKey: TFlatViewChildIdsKey;
}): FlatViewChildByIdsKey[TFlatViewChildIdsKey][] => {
  const flatView = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: viewId,
    flatEntityMaps: flatViewMaps,
  });

  if (!isDefined(flatView)) {
    return [];
  }

  return findManyFlatEntityByIdInFlatEntityMaps({
    flatEntityIds: flatView[flatViewChildIdsKey],
    flatEntityMaps: flatViewChildMaps,
  });
};
