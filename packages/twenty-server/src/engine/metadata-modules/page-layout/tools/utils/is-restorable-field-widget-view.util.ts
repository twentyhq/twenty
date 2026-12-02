import { isNonEmptyString } from '@sniptt/guards';

import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type PageLayoutWidgetViewToolMaps } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-view-tool-maps.type';
import { computeWidgetViewState } from 'src/engine/metadata-modules/page-layout/tools/utils/compute-widget-view-state.util';
import { isViewAnchoredToFieldWidgetRelation } from 'src/engine/metadata-modules/page-layout/tools/utils/is-view-anchored-to-field-widget-relation.util';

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
    | 'flatViewMaps'
    | 'flatObjectMetadataMaps'
    | 'flatViewFieldMaps'
    | 'flatViewFilterMaps'
    | 'flatViewFilterGroupMaps'
    | 'flatViewSortMaps'
  >;
}): boolean =>
  isNonEmptyString(storedViewId) &&
  computeWidgetViewState({ viewId: storedViewId, flatEntityMaps }).status ===
    'VISIBLE' &&
  isViewAnchoredToFieldWidgetRelation({
    viewId: storedViewId,
    relationFlatFieldMetadata,
    flatViewFilterMaps: flatEntityMaps.flatViewFilterMaps,
  });
