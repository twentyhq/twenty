import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type PageLayoutWidgetViewToolMaps } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-view-tool-maps.type';
import { isUsableWidgetFlatView } from 'src/engine/metadata-modules/page-layout/tools/utils/is-usable-widget-flat-view.util';
import { isViewAnchoredToFieldWidgetRelation } from 'src/engine/metadata-modules/page-layout/tools/utils/is-view-anchored-to-field-widget-relation.util';
import { isViewVisibleToCaller } from 'src/engine/metadata-modules/view/utils/is-view-visible-to-caller.util';

export const isRestorableFieldWidgetView = ({
  storedViewId,
  relationFlatFieldMetadata,
  flatEntityMaps,
}: {
  storedViewId: string | null | undefined;
  relationFlatFieldMetadata: Pick<
    FlatFieldMetadata,
    'relationTargetFieldMetadataId'
  >;
  flatEntityMaps: Pick<
    PageLayoutWidgetViewToolMaps,
    'flatViewMaps' | 'flatViewFilterMaps'
  >;
}): boolean => {
  const storedFlatView = isDefined(storedViewId)
    ? findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: storedViewId,
        flatEntityMaps: flatEntityMaps.flatViewMaps,
      })
    : undefined;

  return (
    isUsableWidgetFlatView(storedFlatView) &&
    isViewVisibleToCaller({ view: storedFlatView }) &&
    isViewAnchoredToFieldWidgetRelation({
      viewId: storedFlatView.id,
      relationFlatFieldMetadata,
      flatViewFilterMaps: flatEntityMaps.flatViewFilterMaps,
    })
  );
};
