import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { type WidgetViewState } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-view-tool-context.type';
import { type PageLayoutWidgetViewToolMaps } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-view-tool-maps.type';
import { type WidgetViewSnapshot } from 'src/engine/metadata-modules/page-layout/tools/types/widget-view-snapshot.type';
import { RECORD_TABLE_WIDGET_VIEW_TYPES } from 'src/engine/metadata-modules/view/constants/record-table-widget-view-types.constant';
import { isViewVisibleToCaller } from 'src/engine/metadata-modules/view/utils/is-view-visible-to-caller.util';

const buildWidgetViewSnapshot = ({
  flatView,
  flatObjectMetadata,
  flatEntityMaps,
}: {
  flatView: FlatView;
  flatObjectMetadata: WidgetViewSnapshot['flatObjectMetadata'];
  flatEntityMaps: Pick<
    PageLayoutWidgetViewToolMaps,
    | 'flatViewFieldMaps'
    | 'flatViewFilterMaps'
    | 'flatViewFilterGroupMaps'
    | 'flatViewSortMaps'
  >;
}): WidgetViewSnapshot => {
  const viewFields = findManyFlatEntityByIdInFlatEntityMaps({
    flatEntityIds: flatView.viewFieldIds,
    flatEntityMaps: flatEntityMaps.flatViewFieldMaps,
  })
    .map((viewField) =>
      resolveEffectiveFlatEntity({
        metadataName: 'viewField',
        flatEntity: viewField,
      }),
    )
    .sort(
      (viewFieldA, viewFieldB) => viewFieldA.position - viewFieldB.position,
    );

  return {
    flatView,
    flatObjectMetadata,
    activeViewFields: viewFields.filter((viewField) => viewField.isActive),
    inactiveViewFields: viewFields.filter((viewField) => !viewField.isActive),
    viewFilters: findManyFlatEntityByIdInFlatEntityMaps({
      flatEntityIds: flatView.viewFilterIds,
      flatEntityMaps: flatEntityMaps.flatViewFilterMaps,
    }),
    viewFilterGroups: findManyFlatEntityByIdInFlatEntityMaps({
      flatEntityIds: flatView.viewFilterGroupIds,
      flatEntityMaps: flatEntityMaps.flatViewFilterGroupMaps,
    }),
    viewSorts: findManyFlatEntityByIdInFlatEntityMaps({
      flatEntityIds: flatView.viewSortIds,
      flatEntityMaps: flatEntityMaps.flatViewSortMaps,
    }),
  };
};

export const computeWidgetViewState = ({
  viewId,
  flatEntityMaps,
}: {
  viewId: string;
  flatEntityMaps: Pick<
    PageLayoutWidgetViewToolMaps,
    | 'flatViewMaps'
    | 'flatObjectMetadataMaps'
    | 'flatViewFieldMaps'
    | 'flatViewFilterMaps'
    | 'flatViewFilterGroupMaps'
    | 'flatViewSortMaps'
  >;
}): WidgetViewState => {
  const storedFlatView = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: viewId,
    flatEntityMaps: flatEntityMaps.flatViewMaps,
  });

  if (!isDefined(storedFlatView)) {
    return { status: 'MISSING' };
  }

  const flatView = resolveEffectiveFlatEntity({
    metadataName: 'view',
    flatEntity: storedFlatView,
  });

  if (!flatView.isActive) {
    return { status: 'MISSING' };
  }

  if (!isViewVisibleToCaller({ view: storedFlatView })) {
    return { status: 'PRIVATE' };
  }

  if (!RECORD_TABLE_WIDGET_VIEW_TYPES.includes(flatView.type)) {
    return { status: 'NOT_WIDGET_VIEW', flatView };
  }

  const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: flatView.objectMetadataId,
    flatEntityMaps: flatEntityMaps.flatObjectMetadataMaps,
  });

  if (!isDefined(flatObjectMetadata)) {
    return { status: 'MISSING' };
  }

  return {
    status: 'VISIBLE',
    snapshot: buildWidgetViewSnapshot({
      flatView,
      flatObjectMetadata,
      flatEntityMaps,
    }),
  };
};
